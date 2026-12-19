const { Worker } = require("bullmq");
const connection = require("../config/bullmqConnection");

const Product = require("../models/Product");
const Review = require("../models/Review");

const {
  generateProductDescription,
  generateProductEmbedding,
  analyzeReview,
} = require("../services/aiService");

const aiWorker = new Worker(
  "ai-queue",
  async (job) => {
    switch (job.name) {
      case "generate-description": {
        const product = await Product.findById(job.data.productId);

        if (!product) {
          throw new Error("Product not found");
        }

        const description = await generateProductDescription(product);

        // Save generated description separately for admin approval.
        product.aiGeneratedDescription = description;

        await product.save();

        return {
          success: true,
          productId: product._id,
        };
      }

      case "generate-embedding": {
        const product = await Product.findById(job.data.productId);

        if (!product) {
          throw new Error("Product not found");
        }

        const text = [product.name, product.description]
          .filter(Boolean)
          .join(" ");

        const embedding = await generateProductEmbedding(text);

        // Store only if your Product schema has an embedding field.
        product.embedding = embedding;

        await product.save();

        return {
          success: true,
          productId: product._id,
        };
      }

      case "analyze-review": {
        const review = await Review.findById(job.data.reviewId);

        if (!review) {
          throw new Error("Review not found");
        }

        const analysis = await analyzeReview(review.comment);

        review.sentiment = analysis.sentiment;
        review.sentimentSummary = analysis.summary;

        await review.save();

        return {
          success: true,
          reviewId: review._id,
        };
      }

      default:
        throw new Error(`Unknown AI job: ${job.name}`);
    }
  },
  {
    connection,
    concurrency: 2,
    limiter: {
      max: 10,
      duration: 60000,
    },
  },
);

aiWorker.on("failed", (job, error) => {
  console.error("AI job failed:", job?.id, error.message);
});

aiWorker.on("error", console.error);

module.exports = aiWorker;
