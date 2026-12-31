const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const upload = require("../middlewares/assistantLogoUpload.middleware");
const { getAssistantSettings, updateAssistantSettings, resetAssistantSettings, uploadAssistantLogo, removeAssistantLogo } = require("../controllers/assistantSettings.controller");

router.use(["/:workspaceId/settings", "/:workspaceId/logo"], authMiddleware, authorizeRoles("admin", "superadmin"), checkWorkspaceAccess);

router.get("/:workspaceId/settings", getAssistantSettings);
router.put("/:workspaceId/settings", updateAssistantSettings);
router.delete("/:workspaceId/settings", resetAssistantSettings);
router.post("/:workspaceId/logo", upload.single("logo"), uploadAssistantLogo);
router.delete("/:workspaceId/logo", removeAssistantLogo);

module.exports = router;
