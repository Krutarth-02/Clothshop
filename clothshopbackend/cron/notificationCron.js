const cron = require("node-cron");
const Product = require("../models/Product");
const Workspace = require("../models/Workspace");
const { createNotification } = require("../services/notificationService");

const startNotificationCron = () => {
  // Every day at 9 AM (India time)
  cron.schedule(
    "0 9 * * *",
    async () => {
      try {
        console.log("Low stock cron started");

        const products = await Product.find({
          stock: { $lte: 5 },
          isActive: true,
        });

        for (const product of products) {
          const workspace = await Workspace.findOne({
            _id: product.workspace,
            status: "active",
          }).select("owner");

          if (!workspace) continue;

          const date = new Date().toISOString().slice(0, 10);

          await createNotification({
            recipient: workspace.owner,
            workspace: workspace._id,
            type: "stock",
            title: "Low Stock Alert!",
            message: `${product.name} has only ${product.stock} items left.`,
            data: {
              productId: product._id,
              stock: product.stock,
            },
            dedupeKey: `low-stock:${product._id}:${date}`,
          });
        }

        console.log("Low stock cron completed");
      } catch (error) {
        console.error("Low stock cron error:", error);
      }
    },
    {
      timezone: "Asia/Kolkata",
    },
  );
};

module.exports = startNotificationCron;
