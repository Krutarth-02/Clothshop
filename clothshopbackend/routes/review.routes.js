const express = require("express");
const router = express.Router();

const {
  createReview,
  getProductReviews,
  getMyReviews,
  deleteMyReview,
  getWorkspaceReviews,
  analyzeWorkspaceReviews,
  getAllReviews,
  updateReviewStatus,
} = require("../controllers/review.controller");

const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");

// Public product reviews
router.get("/product/:productId", getProductReviews);

// All other routes protected
router.use(authMiddleware);

// Customer
router.post("/", authorizeRoles("user"), createReview);
router.get("/my-reviews", authorizeRoles("user"), getMyReviews);
router.delete("/:reviewId", authorizeRoles("user"), deleteMyReview);

// Admin
router.get(
  "/workspace/:workspaceId",
  authorizeRoles("admin"),
  getWorkspaceReviews,
);

router.post("/workspace/:workspaceId/analyze", authorizeRoles("admin"), analyzeWorkspaceReviews);

// Super Admin
router.get("/admin/all", authorizeRoles("superadmin"), getAllReviews);

router.patch(
  "/admin/:reviewId/status",
  authorizeRoles("superadmin"),
  updateReviewStatus,
);

module.exports = router;
