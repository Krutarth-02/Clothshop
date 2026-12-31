const mongoose = require("mongoose");

const MAX_MESSAGES = 100; // question/answer pairs per conversation

// One entry per exchange: what the user asked ("you") and what the AI answered ("ai").
const messageSchema = new mongoose.Schema(
  {
    you: { type: String, required: true, maxlength: 4000 },
    ai: { type: String, required: true, maxlength: 12000 },
    products: { type: [mongoose.Schema.Types.Mixed], default: undefined }, // product cards shown with the answer
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// A chat between a signed-in user and an AI assistant: the shopping assistant (customers) or the admin assistant (store admins).
const aiConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true }, // user id
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", index: true }, // workspace id (admin assistant)
    assistant: { type: String, enum: ["shopping", "admin"], required: true },
    title: { type: String, trim: true, maxlength: 80, default: "New conversation" },
    messages: { type: [messageSchema], default: [] }, // [{ you, ai }, ...]
    messageCount: { type: Number, default: 0 }, // number of { you, ai } entries
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

aiConversationSchema.index({ user: 1, assistant: 1, lastMessageAt: -1 });
aiConversationSchema.statics.MAX_MESSAGES = MAX_MESSAGES;

module.exports = mongoose.model("AiConversation", aiConversationSchema);
