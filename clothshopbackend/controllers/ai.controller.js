const shoppingAssistant = require("../services/ai/shoppingAssistant");
const adminAssistant = require("../services/ai/adminAssistant");
const { validateChatBody } = require("../validators/aiValidator");
const { recordExchange } = require("../services/ai/conversationStore");
const { generateProductDescription } = require("../services/aiService");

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

// POST /api/ai/product-description/:workspaceId — drafts a description for the "Add product" form (nothing is saved).
exports.writeProductDescription = async (req, res) => {
  try {
    const clean = (value, max) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
    const name = clean(req.body?.name, 160);
    if (name.length < 2) return res.status(400).json({ success: false, message: "Enter the product name first so the AI knows what to write about." });
    const details = [
      clean(req.body?.category, 80) && `Category: ${clean(req.body.category, 80)}`,
      clean(req.body?.color, 120) && `Colors: ${clean(req.body.color, 120)}`,
      clean(req.body?.sizes, 120) && `Sizes: ${clean(req.body.sizes, 120)}`,
    ].filter(Boolean).join(". ");
    const draft = clean(req.body?.description, 1000);
    const text = await generateProductDescription({
      name,
      category: clean(req.body?.category, 80),
      description: [draft, details].filter(Boolean).join(" | "),
    });
    return res.status(200).json({ success: true, data: { description: String(text || "").trim().slice(0, 1200) } });
  } catch (error) {
    console.error("Product description error:", error.status, error.message);
    const notSetUp = error.status === 503;
    return res.status(notSetUp ? 503 : 500).json({ success: false, message: notSetUp ? "AI is not configured yet." : "The AI could not write a description right now. Please try again." });
  }
};

exports.chatWithAssistant = handle("shopping", ({ message, history }) => shoppingAssistant({ message, history }));
exports.chatWithAdminAssistant = handle("admin", ({ req, message, history }) =>
  adminAssistant({ workspace: req.workspace, message, history }));
