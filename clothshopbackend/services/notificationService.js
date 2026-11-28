const Notification = require("../models/Notification");
const emitNotification = require("../utils/socketEmitter");

const createNotification = async ({
  recipient,
  actor = null,
  workspace = null,
  type,
  title,
  message,
  data = {},
  dedupeKey = null,
}) => {
  try {
    const notification = await Notification.create({
      recipient,
      actor,
      workspace,
      type,
      title,
      message,
      data,
      dedupeKey,
    });

    // Emit only after successful DB save
    emitNotification(notification.toObject());

    return notification;
  } catch (error) {
    // Duplicate cron notification
    if (error.code === 11000) {
      return null;
    }

    throw error;
  }
};

module.exports = createNotification;
