const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const { authorizeRoles } = require("../middlewares/role.middleware");
// Create product
router
  .post(
    "/workspace/:workspaceId",
    authMiddleware,
    authorizeRoles("admin", "superadmin"),
    checkWorkspaceAccess,
    createProduct,
  )

  // Get workspace products
  .get(
    "/workspace/:workspaceId",
    authMiddleware,
    authorizeRoles("admin", "superadmin"),
    checkWorkspaceAccess,
    getWorkspaceProducts,
  )

  // Update product
  .put(
    "/:productId/workspace/:workspaceId",
    authMiddleware,
    authorizeRoles("admin", "superadmin"),
    checkWorkspaceAccess,
    updateProduct,
  )

  // Delete product
  .delete(
    "/:productId/workspace/:workspaceId",
    authMiddleware,
    authorizeRoles("admin", "superadmin"),
    checkWorkspaceAccess,
    deleteProduct,
  );

module.exports = router;
