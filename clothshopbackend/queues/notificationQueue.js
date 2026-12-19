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

module.exports = {
  notificationQueue,
  addNotificationJob,
};
