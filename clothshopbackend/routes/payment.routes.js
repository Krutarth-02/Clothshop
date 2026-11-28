authMiddleware;
const express = require("express");
const router = express.Router();

const {
  getMyPayments,
  getPaymentById,
  getWorkspacePayments,
  getAllPayments,
  getPaymentStats,
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(protect);

// Customer
router.get("/my-payments", authorizeRoles("user"), getMyPayments);

// Admin workspace
router.get(
  "/workspace/:workspaceId",
  authorizeRoles("admin"),
  getWorkspacePayments,
);

// Admin + Super Admin stats
router.get("/stats", authorizeRoles("admin", "superadmin"), getPaymentStats);

// Super Admin
router.get("/admin/all", authorizeRoles("superadmin"), getAllPayments);

// Payment details
router.get(
  "/:paymentId",
  authorizeRoles("user", "admin", "superadmin"),
  getPaymentById,
);

module.exports = router;
