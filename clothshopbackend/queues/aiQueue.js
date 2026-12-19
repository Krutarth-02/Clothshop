const { Queue } = require("bullmq");
const connection = require("../config/bullmqConnection");
const { defaultJobOptions } = require("../config/queueOptions");

const aiQueue = new Queue("ai-queue", {
  connection,
  defaultJobOptions: {
    ...defaultJobOptions,
    attempts: 3,
  },
});

const addAIJob = async (name, data) => {
  const allowedJobs = [
    "generate-description",
    "generate-embedding",
    "analyze-review",
  ];

  if (!allowedJobs.includes(name)) {
    throw new Error("Unsupported AI job");
  }

  return aiQueue.add(name, data);
};

module.exports = { aiQueue, addAIJob };
