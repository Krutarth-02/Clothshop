const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
      index: true,
    },

    type: {
      type: String,
      required: true,
      enum: [
        "order",
        "payment",
        "product",
        "stock",
        "workspace",
        "user",
        "system",
        "reminder",
      ],
    },

    title: {
      type: String,
      required: true,
    },

    message: {
      type: String,
      required: true,
    },

    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    readAt: {
      type: Date,
      default: null,
    },

    dedupeKey: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

// Notification listing optimization
notificationSchema.index({
  recipient: 1,
  createdAt: -1,
});

// Prevent duplicate scheduled notifications
notificationSchema.index(
  { dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      dedupeKey: { $type: "string" },
    },
  },
);
module.exports = mongoose.model("Notification", notificationSchema);
