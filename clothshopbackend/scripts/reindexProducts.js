require("dotenv").config();

const mongoose = require("mongoose");

const Product = require("../models/Product");
const elasticClient = require("../config/elasticsearch");

const {
  createProductIndex,
  indexProduct,
} = require("../services/elasticsearchService");

const connectDB = require("../config/db");

const reindexProducts = async () => {
  try {
    await connectDB();

    await createProductIndex();

    // Clear old index documents before rebuilding
    await elasticClient.deleteByQuery({
      index: process.env.ELASTICSEARCH_INDEX || "products",
      query: {
        match_all: {},
      },
      refresh: true,
    });

    const cursor = Product.find({
      isActive: true,
    }).cursor();

    let count = 0;

    for await (const product of cursor) {
      await indexProduct(product);
      count++;

      if (count % 100 === 0) {
        console.log(`${count} products indexed`);
      }
    }

    console.log(`Reindex completed: ${count} products`);
  } catch (error) {
    console.error("Reindex Error:", error);
  } finally {
    await mongoose.disconnect();
    await elasticClient.close();
  }
};

reindexProducts();
