const shoppingAssistant = require("../services/ai/shoppingAssistant");
const adminAssistant = require("../services/ai/adminAssistant");
const { validateChatBody } = require("../validators/aiValidator");

const handle = (run) => async (req, res) => {
  try {
    const { message, history } = validateChatBody(req.body);
    const data = await run({ req, message, history });
    return res.status(200).json({ success: true, data });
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

exports.chatWithAssistant = handle(({ message, history }) => shoppingAssistant({ message, history }));
exports.chatWithAdminAssistant = handle(({ req, message, history }) =>
  adminAssistant({ workspace: req.workspace, message, history }));
