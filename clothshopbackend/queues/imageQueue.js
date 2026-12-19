const { Queue } = require("bullmq");
const connection = require("../config/bullmqConnection");
const { defaultJobOptions } = require("../config/queueOptions");

const imageQueue = new Queue("image-queue", {
  connection,
  defaultJobOptions,
});

const addImageJob = async (data) => {
  return imageQueue.add("process-image", data);
};

module.exports = { imageQueue, addImageJob };
