const { Queue } = require("bullmq");
const redisConnection = require("../config/redis");

const deliveryQueue = new Queue("delivery-queue", {
  connection: redisConnection,

  defaultJobOptions: {
    attempts: 5,

    backoff: {
      type: "exponential",
      delay: 5000,
    },

    removeOnComplete: {
      count: 1000,
    },

    removeOnFail: {
      count: 5000,
    },
  },
});

module.exports = deliveryQueue;
