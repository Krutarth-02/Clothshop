const { Worker } = require("bullmq");
const connection = require("../config/bullmqConnection");

const Notification = require("../models/Notification");
const { emitToUser } = require("../utils/socketEmitter");
const { sendOrderCreatedMessage } = require("../services/whatsapp.service");

const notificationWorker = new Worker(
  "notification-queue",
  async (job) => {
    // WhatsApp "order received" message (see services/whatsapp.service.js).
    if (job.name === "whatsapp-order-created") {
      const result = await sendOrderCreatedMessage(job.data);
      if (result.skipped) console.warn("WhatsApp message skipped:", result.reason);
      else console.log(`WhatsApp order message accepted by ${result.provider} for order ${job.data.orderNumber || job.data.orderId}: ${result.messageId}`);
      return result;
    }

    const {
      recipient,
      actor,
      workspace,
      type,
      title,
      message,
      data,
      dedupeKey,
    } = job.data;

    const notification = await Notification.findOneAndUpdate(
      { dedupeKey },
      {
        $setOnInsert: {
          recipient,
          actor,
          workspace,
          type,
          title,
          message,
          data,
          isRead: false,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    );

    // Emit only after checking notification state.
    emitToUser(recipient, "notification:new", notification);

    return {
      success: true,
      notificationId: notification._id,
    };
  },
  {
    connection,
    concurrency: 5,
  },
);

notificationWorker.on("failed", (job, error) => {
  console.error("Notification failed:", job?.id, error.message);
});

notificationWorker.on("error", console.error);

module.exports = notificationWorker;
