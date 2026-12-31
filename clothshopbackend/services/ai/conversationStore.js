const mongoose = require("mongoose");
const AiConversation = require("../../models/AiConversation");

const titleFrom = (message) => {
  const text = String(message || "").replace(/\s+/g, " ").trim();
  return text.length > 60 ? `${text.slice(0, 57)}…` : text || "New conversation";
};

// Saves one question + answer. Continues `conversationId` when it belongs to this user (and assistant/store), otherwise
// starts a new conversation. Best-effort: a database problem must never break the chat, so it returns null instead of throwing.
const recordExchange = async ({ userId, workspaceId, assistant, conversationId, message, reply, products }) => {
  try {
    const now = new Date();
    // One { you, ai } entry per exchange: the user's question and the AI's answer.
    const entry = { you: message, ai: reply, ...(products?.length ? { products: products.slice(0, 6) } : {}), createdAt: now };

    if (conversationId && mongoose.isValidObjectId(conversationId)) {
      const filter = { _id: conversationId, user: userId, assistant, messageCount: { $lt: AiConversation.MAX_MESSAGES }, ...(workspaceId ? { workspace: workspaceId } : {}) };
      const updated = await AiConversation.findOneAndUpdate(filter, { $push: { messages: entry }, $inc: { messageCount: 1 }, $set: { lastMessageAt: now } }, { new: true, projection: { _id: 1 } });
      if (updated) return String(updated._id);
    }

    const created = await AiConversation.create({ user: userId, workspace: workspaceId || undefined, assistant, title: titleFrom(message), messages: [entry], messageCount: 1, lastMessageAt: now });
    return String(created._id);
  } catch (error) {
    console.error("AI conversation could not be saved:", error.message);
    return null;
  }
};

module.exports = { recordExchange, titleFrom };
