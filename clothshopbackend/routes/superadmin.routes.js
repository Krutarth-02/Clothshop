const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const {
  getDashboardStats,
  getAllWorkspaces,
  getWorkspaceDetails,
  updateWorkspaceStatus,
  updateWorkspaceSubscription,
  getAllProducts,
  updateProductStatus,
  getSystemHealth,
} = require("../controllers/superadmin.controller");
// All routes require Super Admin access
router.use(authMiddleware);
router.use(authorizeRoles("superadmin"));

// Dashboard
router.get("/dashboard", getDashboardStats);
router.get("/system-health", getSystemHealth);

// Workspace management
router.get("/workspaces", getAllWorkspaces);
router.get("/workspaces/:workspaceId", getWorkspaceDetails);
router.patch("/workspaces/:workspaceId/status", updateWorkspaceStatus);
router.patch("/workspaces/:workspaceId/subscription", updateWorkspaceSubscription);

// Product management
router.get("/products", getAllProducts);
router.patch("/products/:productId/status", updateProductStatus);

module.exports = router;
