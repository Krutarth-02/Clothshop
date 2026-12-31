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
  uploadProductImages,
} = require("../controllers/product.controller");
const imageUpload = require("../middlewares/productImageUpload.middleware");

router.get("/", getAllProducts);
router.get("/search", getAllProducts);
router.get("/:productId", getProductById);
// Upload photos for the Add product form (multipart, field "images")
router.post(
  "/workspace/:workspaceId/images",
  authMiddleware,
  authorizeRoles("admin", "superadmin"),
  checkWorkspaceAccess,
  imageUpload.array("images", 10),
  uploadProductImages,
);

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
