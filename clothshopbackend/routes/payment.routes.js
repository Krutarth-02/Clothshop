const express = require("express");
const router = express.Router();

const {
  getMyPayments,
  getPaymentById,
  getWorkspacePayments,
  getAllPayments,
  getPaymentStats,
} = require("../controllers/payment.controller");

const { createCheckoutSession, verifySession } = require("../controllers/stripe.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");

router.use(authMiddleware);

// Stripe (test mode) — must stay above the "/:paymentId" route
router.post("/stripe/checkout-session", authorizeRoles("user"), createCheckoutSession);
router.get("/stripe/session/:sessionId", authorizeRoles("user"), verifySession);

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
