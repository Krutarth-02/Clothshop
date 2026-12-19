const { Queue } = require("bullmq");
const connection = require("../config/bullmqConnection");
const { defaultJobOptions } = require("../config/queueOptions");

const emailQueue = new Queue("email-queue", {
  connection,
  defaultJobOptions,
});

const addEmailJob = async (data) => {
  return emailQueue.add("send-email", data);
};

module.exports = { emailQueue, addEmailJob };
