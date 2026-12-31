const mongoose = require("mongoose");

const CATEGORIES = ["ui_fix", "bug", "orders", "payments", "delivery", "products", "account", "feature_request", "other"];
const STATUSES = ["open", "in_progress", "resolved", "closed"];

// A support request an admin raises from the top bar: what kind of problem it is, the details, and optional screenshots.
const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, unique: true, index: true },
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: String, enum: CATEGORIES, required: true },
    subject: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
    details: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    pageUrl: { type: String, trim: true, maxlength: 300 }, // the admin page they were on, to help reproduce the problem
    screenshots: { type: [String], default: [] }, // /uploads/<file>
    status: { type: String, enum: STATUSES, default: "open", index: true },
  },
  { timestamps: true }
);

supportTicketSchema.statics.CATEGORIES = CATEGORIES;
supportTicketSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("SupportTicket", supportTicketSchema);
