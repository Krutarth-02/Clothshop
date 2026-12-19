require("dotenv").config();

const connectDB = require("../config/db");
const { startWorkers, closeWorkers } = require("./index");

const start = async () => {
  try {
    await connectDB();

    startWorkers();

    console.log("Worker process running");
  } catch (error) {
    console.error("Worker startup failed:", error);

    process.exit(1);
  }
};

const shutdown = async () => {
  console.log("Worker shutting down");

  await closeWorkers();

  process.exit(0);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

start();
