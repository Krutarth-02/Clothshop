const MAX_MESSAGE = 2000;
const MAX_HISTORY = 10;

// Returns { message, history } or throws an error with status 400.
const validateChatBody = (body = {}) => {
  const fail = (text) => {
    const error = new Error(text);
    error.status = 400;
    throw error;
  };
  const { message, history = [] } = body;
  if (typeof message !== "string" || !message.trim()) fail("Message is required.");
  if (message.length > MAX_MESSAGE) fail("Message is too long.");
  if (!Array.isArray(history) || history.length > MAX_HISTORY) fail("Invalid conversation history.");
  const safeHistory = history.map((item) => {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string" || item.content.length > MAX_MESSAGE) {
      fail("Invalid conversation history.");
    }
    return { role: item.role, content: item.content };
  });
  return { message: message.trim(), history: safeHistory };
};

module.exports = { validateChatBody };
