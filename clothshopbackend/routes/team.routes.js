const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const { apiLimiter } = require("../middlewares/rateLimiter.middleware");
const { listMembers, inviteMember, resendInvite, updateMember, removeMember, getInvite, acceptInvite } = require("../controllers/team.controller");

// Public: the person who got the email opens their invitation and joins.
router.get("/invite/:token", getInvite);
router.post("/invite/:token/accept", apiLimiter, acceptInvite);

// Admin: manage the team of a store they own.
const admin = [authMiddleware, authorizeRoles("admin", "superadmin"), checkWorkspaceAccess];
router.get("/:workspaceId/members", ...admin, listMembers);
router.post("/:workspaceId/invites", ...admin, inviteMember);
router.post("/:workspaceId/members/:memberId/resend", ...admin, resendInvite);
router.patch("/:workspaceId/members/:memberId", ...admin, updateMember);
router.delete("/:workspaceId/members/:memberId", ...admin, removeMember);

module.exports = router;
