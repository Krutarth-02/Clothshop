const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    message: { type: String },
    type: { type: String, enum: ["order", "delivery_reminder"] },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    scheduleVersion: { type: Number, min: 1 },
    sourceKey: { type: String, default: () => new mongoose.Types.ObjectId().toHexString() },
    isRead: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

NotificationSchema.index({ user: 1, sourceKey: 1 }, { unique: true });
module.exports = mongoose.model("Notification", NotificationSchema);
