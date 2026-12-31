const express = require("express");
const rateLimit = require("express-rate-limit");
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const { requireFeature } = require("../middlewares/subscription.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const { chatWithAssistant, chatWithAdminAssistant, writeProductDescription } = require("../controllers/ai.controller");
const { listMyConversations, getConversation, deleteConversation, listAllConversations, getAssistantAnalytics } = require("../controllers/aiConversation.controller");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many AI requests. Please slow down." },
});

router.post("/shopping-assistant", authMiddleware, aiLimiter, chatWithAssistant);
router.post(
  "/admin-assistant/:workspaceId",
  authMiddleware,
  authorizeRoles("admin", "superadmin"),
  aiLimiter,
  checkWorkspaceAccess,
  chatWithAdminAssistant,
);

router.post(
  "/product-description/:workspaceId",
  authMiddleware,
  authorizeRoles("admin", "superadmin"),
  aiLimiter,
  checkWorkspaceAccess,
  requireFeature("aiDescription"),
  writeProductDescription,
);

router.get("/analytics/:workspaceId", authMiddleware, authorizeRoles("admin", "superadmin"), checkWorkspaceAccess, getAssistantAnalytics);

// Conversation history. "/conversations/all" must stay above "/conversations/:conversationId".
router.get("/conversations", authMiddleware, listMyConversations);
router.get("/conversations/all", authMiddleware, authorizeRoles("superadmin"), listAllConversations);
router.get("/conversations/:conversationId", authMiddleware, getConversation);
router.delete("/conversations/:conversationId", authMiddleware, deleteConversation);

module.exports = router;
