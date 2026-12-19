const { Worker } = require("bullmq");
const connection = require("../config/bullmqConnection");
const cloudinary = require("../config/cloudinary");

const imageWorker = new Worker(
  "image-queue",
  async (job) => {
    const { publicId } = job.data;

    if (!publicId) {
      throw new Error("Cloudinary publicId is required");
    }

    const result = await cloudinary.api.resource(publicId, {
      resource_type: "image",
    });

    return {
      success: true,
      publicId,
      secureUrl: result.secure_url,
    };
  },
  {
    connection,
    concurrency: 3,
  },
);

imageWorker.on("failed", (job, error) => {
  console.error("Image job failed:", job?.id, error.message);
});

imageWorker.on("error", console.error);

module.exports = imageWorker;
