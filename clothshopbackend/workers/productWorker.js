const { Worker } = require("bullmq");

const mongoose = require("mongoose");

const bullmqConnection = require("../config/bullmqConnection");

const Product = require("../models/Product");

const {
  indexProduct,
  removeProduct,
} = require("../services/elasticsearchService");

const { clearProductSearchCache } = require("../services/redisService");

const productWorker = new Worker(
  "product-queue",

  async (job) => {
    const { productId } = job.data;

    console.log(`Processing product job: ${productId}`);

    if (!mongoose.isValidObjectId(productId)) {
      throw new Error("Invalid product ID");
    }

    // Always fetch latest product state
    const product = await Product.findById(productId);

    // Product no longer exists
    if (!product) {
      await removeProduct(productId);

      await clearProductSearchCache();

      return {
        success: true,
        action: "removed",
        productId,
      };
    }

    // Sync latest state with Elasticsearch.
    // Your existing indexProduct function should:
    // 1. Check product.isActive
    // 2. Check workspace.status
    // 3. Index active products
    // 4. Remove inactive products
    await indexProduct(product);

    // Clear cached product search results
    await clearProductSearchCache();

    console.log(`Product indexed successfully: ${productId}`);

    return {
      success: true,
      action: "synced",
      productId,
    };
  },

  {
    connection: bullmqConnection,

    concurrency: 5,
  },
);

// Job completed
productWorker.on("completed", (job, result) => {
  console.log("Product job completed:", {
    jobId: job.id,
    result,
  });
});

// Job failed
productWorker.on("failed", (job, error) => {
  console.error("Product job failed:", {
    jobId: job?.id,
    error: error.message,
    attemptsMade: job?.attemptsMade,
  });
});

// Worker error
productWorker.on("error", (error) => {
  console.error("Product worker error:", error);
});

module.exports = productWorker;
