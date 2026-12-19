const { Queue } = require("bullmq");
const connection = require("../config/bullmqConnection");
const { defaultJobOptions } = require("../config/queueOptions");

const orderQueue = new Queue("order-queue", {
  connection,
  defaultJobOptions,
});

const addOrderJob = async (data) => {
  return orderQueue.add("process-order", data);
};

module.exports = { orderQueue, addOrderJob };
