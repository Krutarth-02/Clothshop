const IORedis = require("ioredis");

const bullmqConnection = new IORedis(
  process.env.REDIS_URL || "redis://localhost:6379",
  {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  },
);

bullmqConnection.on("connect", () => {
  console.log("BullMQ Redis connecting...");
});

bullmqConnection.on("ready", () => {
  console.log("BullMQ Redis connected successfully");
});

bullmqConnection.on("error", (error) => {
  console.error("BullMQ Redis error:", error.message);
});

module.exports = bullmqConnection;
