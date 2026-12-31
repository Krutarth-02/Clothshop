const { Queue } = require("bullmq");
const connection = require("../config/bullmqConnection");
const { defaultJobOptions } = require("../config/queueOptions");

const notificationQueue = new Queue("notification-queue", {
  connection,
  defaultJobOptions,
});

const addNotificationJob = async (data) => {
  return notificationQueue.add("create-notification", data);
};

// "Your order was received" WhatsApp message. One job per order (the jobId de-duplicates re-sends).
const addWhatsAppOrderJob = async ({ orderId, orderNumber, phone, name, workspaceId }) => {
  return notificationQueue.add(
    "whatsapp-order-created",
    { orderId, orderNumber, phone, name, workspaceId },
    {
      jobId: `whatsapp-order-created-${orderId}`,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    },
  );
};

module.exports = {
  notificationQueue,
  addNotificationJob,
  addWhatsAppOrderJob,
};
