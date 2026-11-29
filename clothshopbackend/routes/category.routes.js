const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const {
  getWorkspaceCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/category.controller");

router.use(authMiddleware, authorizeRoles("admin", "superadmin"));
router.get("/workspace/:workspaceId", checkWorkspaceAccess, getWorkspaceCategories);
router.post("/workspace/:workspaceId", checkWorkspaceAccess, createCategory);
router.put("/:categoryId/workspace/:workspaceId", checkWorkspaceAccess, updateCategory);
router.delete("/:categoryId/workspace/:workspaceId", checkWorkspaceAccess, deleteCategory);

module.exports = router;
