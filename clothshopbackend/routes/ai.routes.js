const express = require("express");
const rateLimit = require("express-rate-limit");
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const { chatWithAssistant, chatWithAdminAssistant } = require("../controllers/ai.controller");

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

module.exports = router;
