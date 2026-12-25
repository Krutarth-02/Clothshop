const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const checkWorkspaceAccess = require("../middlewares/workspace.middleware");
const  authorizeRoles  = require("../middlewares/role.middleware");
const { enforceProductLimit } = require("../middlewares/subscription.middleware");
const {
  createProduct,
  getAllProducts,
  getProductById,
  getWorkspaceProducts,
  updateProduct,
  deleteProduct,
} = require("../controllers/product.controller");

router.get("/", getAllProducts);
router.get("/search", getAllProducts);
router.get("/:productId", getProductById);
// Create product
router.post(
  "/workspace/:workspaceId",
  authMiddleware,
  authorizeRoles("admin", "superadmin"),
  checkWorkspaceAccess,
  enforceProductLimit,
  createProduct,
);

// Get workspace products
router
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
