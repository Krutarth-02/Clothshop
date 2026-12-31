const shoppingAssistant = require("../services/ai/shoppingAssistant");
const adminAssistant = require("../services/ai/adminAssistant");
const { validateChatBody } = require("../validators/aiValidator");
const { recordExchange } = require("../services/ai/conversationStore");

// `assistant` is stored with each conversation so history can be listed per assistant.
const handle = (assistant, run) => async (req, res) => {
  try {
    const { message, history } = validateChatBody(req.body);
    const data = await run({ req, message, history });
    // Keep a copy of the conversation (best-effort; returns the conversation id so the next message continues it).
    const conversationId = await recordExchange({
      userId: req.user._id, workspaceId: req.workspace?._id, assistant,
      conversationId: req.body?.conversationId, message, reply: data?.reply, products: data?.products,
    });
    return res.status(200).json({ success: true, data: { ...data, conversationId } });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ success: false, message: error.message });
    console.error("AI Assistant Error:", error.status, error.code, error.message);
    const status = error.status === 503 ? 503 : 500;
    return res.status(status).json({
      success: false,
      message: status === 503 ? "AI assistant is not configured yet." : "AI assistant is temporarily unavailable.",
    });
  }
};

exports.chatWithAssistant = handle("shopping", ({ message, history }) => shoppingAssistant({ message, history }));
exports.chatWithAdminAssistant = handle("admin", ({ req, message, history }) =>
  adminAssistant({ workspace: req.workspace, message, history }));
