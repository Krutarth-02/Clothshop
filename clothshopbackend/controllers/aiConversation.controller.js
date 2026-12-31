const mongoose = require("mongoose");
const AiConversation = require("../models/AiConversation");

const ASSISTANTS = ["shopping", "admin"];
const badId = (res) => res.status(400).json({ success: false, message: "Invalid conversation id." });

// GET /api/ai/conversations?assistant=shopping|admin&workspaceId=… — the signed-in user's own history, newest first.
const listMyConversations = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (ASSISTANTS.includes(req.query.assistant)) filter.assistant = req.query.assistant;
    if (req.query.workspaceId) {
      if (!mongoose.isValidObjectId(req.query.workspaceId)) return badId(res);
      filter.workspace = req.query.workspaceId;
    }
    const data = await AiConversation.find(filter).select("title assistant messageCount lastMessageAt workspace").sort({ lastMessageAt: -1 }).limit(30).lean();
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/ai/conversations/:conversationId — one full conversation (its owner, or a super admin).
const getConversation = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.conversationId)) return badId(res);
    const filter = { _id: req.params.conversationId, ...(req.user.role === "superadmin" ? {} : { user: req.user._id }) };
    const conversation = await AiConversation.findOne(filter).populate("user", "fullName email").lean();
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found." });
    return res.json({ success: true, data: conversation });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/ai/conversations/:conversationId — a user removes one of their own conversations.
const deleteConversation = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.conversationId)) return badId(res);
    const result = await AiConversation.deleteOne({ _id: req.params.conversationId, user: req.user._id });
    if (!result.deletedCount) return res.status(404).json({ success: false, message: "Conversation not found." });
    return res.json({ success: true, message: "Conversation deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/ai/conversations/all?assistant=…&page=1 — platform-wide history for the super admin (titles only, no messages).
const listAllConversations = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 50;
    const filter = ASSISTANTS.includes(req.query.assistant) ? { assistant: req.query.assistant } : {};
    const [data, total] = await Promise.all([
      AiConversation.find(filter).select("title assistant messageCount lastMessageAt user workspace").populate("user", "fullName email role").populate("workspace", "name").sort({ lastMessageAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AiConversation.countDocuments(filter),
    ]);
    return res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const DAY = 24 * 60 * 60 * 1000;
const STOP = new Set("a an and are as at be but by can could did do does for from get give had has have how i if in is it its me my of on or our please show so tell that the their them there these they this to us was we what when where which who why will with would you your hi hello hey ok okay kiku today new".split(" "));

// GET /api/ai/analytics/:workspaceId — how this store's admin assistant is being used (last 30 days).
const getAssistantAnalytics = async (req, res) => {
  try {
    const days = 30;
    const since = new Date(Date.now() - days * DAY);
    const conversations = await AiConversation.find({ workspace: req.workspace._id, assistant: "admin", lastMessageAt: { $gte: since } })
      .select("title messages.you messages.createdAt lastMessageAt").limit(500).lean();

    const perDay = new Map();
    for (let i = 13; i >= 0; i -= 1) perDay.set(new Date(Date.now() - i * DAY).toISOString().slice(0, 10), 0);
    const hours = new Array(24).fill(0);
    const words = new Map();
    const recent = [];
    let questions = 0;
    for (const conversation of conversations) {
      for (const message of conversation.messages || []) {
        const at = new Date(message.createdAt);
        if (!(at >= since)) continue;
        questions += 1;
        const key = at.toISOString().slice(0, 10);
        if (perDay.has(key)) perDay.set(key, perDay.get(key) + 1);
        hours[at.getHours()] += 1;
        for (const word of String(message.you).toLowerCase().match(/[a-z]{3,}/g) || []) if (!STOP.has(word)) words.set(word, (words.get(word) || 0) + 1);
        recent.push({ question: String(message.you).slice(0, 160), at });
      }
    }
    recent.sort((a, b) => b.at - a.at);
    const total = await AiConversation.countDocuments({ workspace: req.workspace._id, assistant: "admin" });
    return res.json({
      success: true,
      data: {
        days,
        conversations: conversations.length,
        questions,
        allTimeConversations: total,
        avgPerConversation: conversations.length ? Number((questions / conversations.length).toFixed(1)) : 0,
        perDay: [...perDay.entries()].map(([date, count]) => ({ date, count })),
        hours,
        topWords: [...words.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([word, count]) => ({ word, count })),
        recent: recent.slice(0, 8),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { listMyConversations, getConversation, deleteConversation, listAllConversations, getAssistantAnalytics };
