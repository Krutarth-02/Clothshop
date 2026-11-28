const mongoose = require("mongoose");

const DeliverySchema = new mongoose.Schema(
  {
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    nextReminderAt: {
      type: Date,
      default() { return this.startAt; },
    },
    availabilityStatus: {
      type: String,
      enum: ["awaiting_response", "available"],
      default: "awaiting_response",
    },
    availabilityConfirmedAt: Date,
    scheduleVersion: { type: Number, default: 1 },
    reminderSequence: { type: Number, default: 0 },
    confirmationNotifiedAt: Date,
  },
  { _id: false },
);

const PaymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    productId: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
      ],
      required: true,
      validate: {
        validator: (products) => Array.isArray(products) && products.length > 0,
        message: "At least one product is required.",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isFinite,
        message: "Enter a valid total amount.",
      },
    },
    paymentMethod: { type: String, enum: ["cod", "online"], default: "cod" },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    paidAt: { type: Date },
    discountAmount: { type: Number, min: 0, default: 0 },
    subtotal: { type: Number, min: 0 },
    orderStatus: { type: String, enum: ["confirmed", "cancelled", "delivered"] },
    delivery: { type: DeliverySchema },
    requestId: { type: String },
    requestFingerprint: { type: String },
    shippingAddress: {
      fullName: String,
      phone: String,
      addressLine: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
    },
    items: [{
      _id: false,
      productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      name: String,
      image: String,
      color: String,
      size: String,
      quantity: Number,
      unitPrice: Number,
      lineTotal: Number,
    }],
  },
  { timestamps: true },
);

PaymentSchema.index({ userId: 1, createdAt: -1, _id: -1 });
PaymentSchema.index({ orderStatus: 1, "delivery.availabilityStatus": 1, "delivery.nextReminderAt": 1 });
PaymentSchema.index({ orderStatus: 1, "delivery.confirmationNotifiedAt": 1, "delivery.startAt": 1 });
PaymentSchema.index({ userId: 1, requestId: 1 }, {
  name: "unique_checkout_request",
  unique: true,
  partialFilterExpression: { requestId: { $type: "string" } },
});
const Payment = mongoose.model("Payment", PaymentSchema);
module.exports = Payment;
