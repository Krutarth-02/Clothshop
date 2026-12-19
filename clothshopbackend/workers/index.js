const productWorker = require("./productWorker");
const emailWorker = require("./emailWorker");
const orderWorker = require("./orderWorker");
const notificationWorker = require("./notificationWorker");
const aiWorker = require("./aiWorker");
const imageWorker = require("./imageWorker");

const workers = [
  productWorker,
  emailWorker,
  orderWorker,
  notificationWorker,
  aiWorker,
  imageWorker,
];

const startWorkers = () => {
  console.log("All background workers initialized");

  return workers;
};

const closeWorkers = async () => {
  await Promise.all(workers.map((worker) => worker.close()));

  console.log("All workers closed");
};

module.exports = {
  startWorkers,
  closeWorkers,
};
