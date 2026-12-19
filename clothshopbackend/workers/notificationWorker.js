const { Worker } = require("bullmq");
const connection = require("../config/bullmqConnection");

const Notification = require("../models/Notification");
const { emitToUser } = require("../utils/socketEmitter");

const notificationWorker = new Worker(
  "notification-queue",
  async (job) => {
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
