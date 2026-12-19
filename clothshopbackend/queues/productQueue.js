const { Queue } = require("bullmq");
const bullmqConnection = require("../config/bullmqConnection");

const productQueue = new Queue("product-queue", {
  connection: bullmqConnection,

  defaultJobOptions: {
    attempts: 5,

    backoff: {
      type: "exponential",
      delay: 2000,
    },

    removeOnComplete: {
      count: 1000,
    },

    removeOnFail: {
      count: 5000,
    },
  },
});

// Add product sync job
const addProductJob = async (productId) => {
  return productQueue.add(
    "sync-product",
    {
      productId: productId.toString(),
    },
    {
      // Every update gets a separate job.
      // Worker always fetches the latest MongoDB state.
      jobId: `product-sync-${productId}-${Date.now()}`,
    },
  );
};

module.exports = {
  productQueue,
  addProductJob,
};
