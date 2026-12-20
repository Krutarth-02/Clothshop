const { Queue } = require("bullmq");
const redisConnection = require("../config/redis");

const deliveryQueue = new Queue("delivery-queue", {
  connection: redisConnection,
});

const scheduleDeliverySync = async () => {
  await deliveryQueue.upsertJobScheduler(
    "delivery-status-sync-scheduler",
    {
      every: 5 * 60 * 1000,
    },
    {
      name: "sync-active-deliveries",
      data: {},
      opts: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
      },
    },
  );
};

module.exports = scheduleDeliverySync;
