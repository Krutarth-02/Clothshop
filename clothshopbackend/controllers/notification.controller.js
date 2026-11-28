const Notification = require("../models/Notification");
const Payment = require("../models/Payment");
const mongoose = require("mongoose");
const { publishNotification } = require("../config/socket");

const awaitingDelivery = {
  orderStatus: "confirmed",
  status: { $in: ["pending", "paid"] },
  "delivery.availabilityStatus": "awaiting_response",
};

const saveNotification = async (fields) => {
  let notification;
  try {
    notification = await Notification.create(fields);
  } catch (err) {
    if (err.code !== 11000 || !fields.sourceKey) throw err;
    notification = await Notification.findOne({ user: fields.user, sourceKey: fields.sourceKey });
    if (!notification) throw err;
    return { notification, created: false };
  }

  publishNotification(String(notification.user));
  return { notification, created: true };
};

const createNotification = async (req, res, next) => {
  try {
    const { title, sourceKey } = req.body || {};

    if (typeof title !== "string" || !title.trim() || title.length > 200) {
      return res.status(400).json({ message: "Enter a title of up to 200 characters." });
    }
    if (sourceKey !== undefined && (typeof sourceKey !== "string" || !sourceKey.trim() || sourceKey.length > 200)) {
      return res.status(400).json({ message: "Enter a valid source key of up to 200 characters." });
    }

    const { notification, created } = await saveNotification({
      user: req.user.userId,
      title: title.trim(),
      sourceKey: sourceKey === undefined ? undefined : `manual:${sourceKey.trim()}`,
    });

    return res.status(created ? 201 : 200).json({ data: notification });
  } catch (err) {
    next(err);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const data = await Notification.find({
      user: req.user.userId,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: -1, _id: -1 })
      .lean();
    const reminders = data.filter((item) => item.type === "delivery_reminder" && item.orderId);
    if (reminders.length) {
      const orders = await Payment.find({
        ...awaitingDelivery,
        userId: req.user.userId,
        _id: { $in: reminders.map((item) => item.orderId) },
      }).select("delivery.scheduleVersion").lean();

      const versions = new Map(orders.map((order) => [String(order._id), order.delivery.scheduleVersion]));
      for (const reminder of reminders) {
        reminder.canRespond = Number.isInteger(reminder.scheduleVersion) &&
          versions.get(String(reminder.orderId)) === reminder.scheduleVersion;
      }
    }
    return res.json({ data });
  } catch (err) {
    next(err);
  }
};

const parseUtcDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
    return null;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value ? date : null;
};

const respondToDelivery = async (req, res, next) => {
  try {
    const { notificationId } = req.params;
    const { action, startAt, endAt } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(notificationId) || !["confirm", "reschedule"].includes(action)) {
      return res.status(400).json({ message: "Choose a valid delivery reminder and action." });
    }

    const reminder = await Notification.findOne({
      _id: notificationId,
      user: req.user.userId,
      type: "delivery_reminder",
      isDeleted: { $ne: true },
    }).lean();
    if (!reminder?.orderId || !Number.isInteger(reminder.scheduleVersion)) {
      return res.status(404).json({ message: "Delivery reminder not found." });
    }

    const now = new Date();
    let update;
    if (action === "confirm") {
      update = {
        $set: {
          "delivery.availabilityStatus": "available",
          "delivery.availabilityConfirmedAt": now,
          "delivery.nextReminderAt": null,
        },
      };
    } else {
      const start = parseUtcDate(startAt);
      const end = parseUtcDate(endAt);
      if (!start || !end || start <= now || end <= start) {
        return res.status(400).json({ message: "Choose a future delivery slot that ends after it starts." });
      }
      update = {
        $set: {
          "delivery.startAt": start,
          "delivery.endAt": end,
          "delivery.nextReminderAt": start,
          "delivery.reminderSequence": 0,
        },
        $inc: { "delivery.scheduleVersion": 1 },
      };
    }

    const result = await Payment.updateOne({
      ...awaitingDelivery,
      _id: reminder.orderId,
      userId: req.user.userId,
      "delivery.scheduleVersion": reminder.scheduleVersion,
    }, update, { runValidators: true });
    if (!result.matchedCount) {
      return res.status(409).json({ message: "This delivery slot has already changed or been confirmed." });
    }

    publishNotification(req.user.userId);
    return res.json({
      message: action === "confirm" ? "Availability confirmed." : "Delivery rescheduled.",
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getNotifications, createNotification, respondToDelivery, saveNotification };
