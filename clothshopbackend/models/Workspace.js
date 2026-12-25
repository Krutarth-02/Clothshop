const mongoose = require("mongoose");
const { PLAN_IDS } = require("../config/plans");

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    description: {
      type: String,
      default: "",
    },

    logo: {
      type: String,
      default: "",
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },

    // Subscription plan. Absent on stores created before plans existed (treated as legacy full access).
    subscription: {
      plan: { type: String, enum: PLAN_IDS },
      billingCycle: { type: String, enum: ["monthly", "yearly"] },
      startedAt: { type: Date },
      expiresAt: { type: Date },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Workspace", workspaceSchema);
