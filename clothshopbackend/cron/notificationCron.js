const cron = require("node-cron");
const Notification = require("../models/Notification");
const Payment = require("../models/Payment");
const { saveNotification } = require("../controllers/notification.controller");

const confirmedOrder = {
  orderStatus: "confirmed",
  status: { $in: ["pending", "paid"] },
};
const awaitingDelivery = {
  ...confirmedOrder,
  "delivery.availabilityStatus": "awaiting_response",
};
const oneDay = 24 * 60 * 60 * 1000;
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const slot = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

const notifyOrderConfirmed = async (order) => {
  const { startAt, endAt } = order.delivery;
  const items = (order.items || [])
    .filter((item) => item.name)
    .map((item) =>
      Number.isFinite(item.unitPrice)
        ? `${item.name} × ${item.quantity} (${money.format(item.unitPrice)} each)`
        : item.name,
    );
  const summary = items.length ? `${items.join(", ")}. ` : "";
  await saveNotification({
    user: order.userId,
    orderId: order._id,
    sourceKey: `order:${order._id}:confirmed`,
    type: "order",
    title: "Order placed successfully",
    message: `${summary}Total: ${money.format(order.totalAmount)}. Preferred delivery: ${slot.formatRange(startAt, endAt)} IST.`,
  });
  await Payment.updateOne(
    {
      _id: order._id,
      "delivery.confirmationNotifiedAt": null,
    },
    { $set: { "delivery.confirmationNotifiedAt": new Date() } },
  );
};

const runNotificationJobs = async () => {
  const now = new Date();
  const confirmations = await Payment.find({
    ...confirmedOrder,
    "delivery.startAt": { $type: "date" },
    "delivery.endAt": { $type: "date" },
    "delivery.confirmationNotifiedAt": null,
  })
    .sort({ "delivery.startAt": 1, _id: 1 })
    .limit(100)
    .select("userId items totalAmount delivery")
    .lean();

  for (const order of confirmations) {
    try {
      const { startAt, endAt } = order.delivery;
      if (endAt <= startAt) continue;

      await notifyOrderConfirmed(order);
    } catch (err) {
      console.error(
        "Order confirmation notification failed:",
        String(order._id),
        err.name,
      );
    }
  }

  const reminders = await Payment.find({
    ...awaitingDelivery,
    "delivery.confirmationNotifiedAt": { $type: "date" },
    "delivery.nextReminderAt": { $lte: now },
  })
    .sort({ "delivery.nextReminderAt": 1, _id: 1 })
    .limit(100)
    .select("userId delivery")
    .lean();

  for (const order of reminders) {
    try {
      const { startAt, endAt, scheduleVersion, reminderSequence } =
        order.delivery;
      const slotPassed = now >= endAt;
      await saveNotification({
        user: order.userId,
        orderId: order._id,
        sourceKey: `order:${order._id}:delivery:${scheduleVersion}:${reminderSequence}`,
        type: "delivery_reminder",
        scheduleVersion,
        title: slotPassed
          ? "Confirm your delivery availability"
          : "Are you available for delivery today?",
        message: slotPassed
          ? "Your previous delivery slot has passed. Let us know if you are available today or choose a new slot."
          : `Your delivery slot is ${slot.formatRange(startAt, endAt)} IST.`,
      });
      await Payment.updateOne(
        {
          ...awaitingDelivery,
          _id: order._id,
          "delivery.scheduleVersion": scheduleVersion,
          "delivery.reminderSequence": reminderSequence,
        },
        {
          $set: { "delivery.nextReminderAt": new Date(now.getTime() + oneDay) },
          $inc: { "delivery.reminderSequence": 1 },
        },
      );
    } catch (err) {
      console.error("Delivery reminder failed:", String(order._id), err.name);
    }
  }
};

const startNotificationCron = async () => {
  await Promise.all([Notification.init(), Payment.init()]);
  return cron.schedule("* * * * *", runNotificationJobs, { noOverlap: true });
};

module.exports = { startNotificationCron, notifyOrderConfirmed };
