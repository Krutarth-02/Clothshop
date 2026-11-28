const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const uploadWorkspaceLogo = require("../middlewares/workspaceLogoUpload.middleware");
const {
  createWorkspace,
  updateWorkspace,
  getAllWorkspaces,
  getMyWorkspaces,
} = require("../controllers/workspace.controller");

// Admin creates workspace
router
  .post("/", authMiddleware, authorizeRoles("admin"), createWorkspace)

  // Admin updates its workspace profile and logo.
  .patch(
    "/:workspaceId",
    authMiddleware,
    authorizeRoles("admin"),
    checkWorkspaceAccess,
    uploadWorkspaceLogo.single("logo"),
    updateWorkspace,
  )

  // Admin gets own workspaces
  .get("/my", authMiddleware, authorizeRoles("admin"), getMyWorkspaces)

  // Superadmin gets all workspaces
  .get("/", authMiddleware, authorizeRoles("superadmin"), getAllWorkspaces);

module.exports = router;
