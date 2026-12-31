const mongoose = require("mongoose");

// One row per WhatsApp message attempt, so admins can see what was sent to customers and why a message failed.
const whatsAppMessageSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", index: true },
    orderNumber: { type: String, trim: true },
    customerName: { type: String, trim: true },
    phone: { type: String, trim: true }, // the customer's number from the checkout delivery details
    provider: { type: String, enum: ["meta", "twilio"] },
    status: { type: String, enum: ["sent", "failed", "skipped"], required: true, index: true },
    providerMessageId: { type: String },
    error: { type: String },
  },
  { timestamps: true }
);

whatsAppMessageSchema.index({ workspace: 1, createdAt: -1 });

module.exports = mongoose.model("WhatsAppMessage", whatsAppMessageSchema);
