const mongoose = require("mongoose");

// People an admin invites to help run a store. The invite link carries a random token; only its hash is stored.
const teamMemberSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    fullName: { type: String, trim: true, maxlength: 120, default: "" },
    role: { type: String, enum: ["manager", "staff", "support", "viewer"], default: "staff" },
    status: { type: String, enum: ["invited", "active"], default: "invited", index: true },
    // Per-person overrides of the role defaults: { products: "none"|"view"|"edit", ... }. Absent = use the role defaults.
    permissions: { type: mongoose.Schema.Types.Mixed },
    tokenHash: { type: String, select: false, index: true },
    expiresAt: { type: Date },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    invitedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

teamMemberSchema.index({ workspace: 1, email: 1 }, { unique: true });

module.exports = mongoose.model("TeamMember", teamMemberSchema);
