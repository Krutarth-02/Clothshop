const { Worker } = require("bullmq");
const connection = require("../config/bullmqConnection");

const Order = require("../models/Order");
const User = require("../models/User");

const { addEmailJob } = require("../queues/emailQueue");
const { addNotificationJob } = require("../queues/notificationQueue");

const orderWorker = new Worker(
  "order-queue",
  async (job) => {
    const { orderId } = job.data;

    const order = await Order.findById(orderId).populate(
      "user",
      "fullName email",
    );

    if (!order) {
      throw new Error("Order not found");
    }

    const user = order.user;

    if (!user) {
      throw new Error("Order customer not found");
    }

    // Email only for confirmed order
    if (["pending", "confirmed", "processing"].includes(order.orderStatus)) {
      await addEmailJob({
        to: user.email,
        subject: `Order ${order.orderNumber} update`,
        text:
          order.orderStatus === "pending"
            ? `Thanks! We received your order ${order.orderNumber}.`
            : `Your order ${order.orderNumber} is ${order.orderStatus}.`,
      });

      // New orders already create an in-app notification in the controller.
      if (order.orderStatus !== "pending") await addNotificationJob({
        recipient: user._id.toString(),
        type: "order",
        title: "Order update",
        message: `Your order ${order.orderNumber} is ${order.orderStatus}.`,
        data: {
          orderId: order._id.toString(),
        },
        dedupeKey: `order-${order._id}-${order.orderStatus}`,
      });
    }

    return {
      success: true,
      orderId,
    };
  },
  {
    connection,
    concurrency: 5,
  },
);

orderWorker.on("failed", (job, error) => {
  console.error("Order worker failed:", job?.id, error.message);
});

orderWorker.on("error", console.error);

module.exports = orderWorker;
