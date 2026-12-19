const { Worker } = require("bullmq");
const connection = require("../config/bullmqConnection");
const { sendQueuedEmail } = require("../services/emailService");

const emailWorker = new Worker(
  "email-queue",
  async (job) => {
    const result = await sendQueuedEmail(job.data);

    return {
      success: true,
      messageId: result.messageId,
    };
  },
  {
    connection,
    concurrency: 5,
  },
);

emailWorker.on("completed", (job) => {
  console.log("Email sent:", job.id);
});

emailWorker.on("failed", (job, error) => {
  console.error("Email failed:", job?.id, error.message);
});

emailWorker.on("error", console.error);

module.exports = emailWorker;
