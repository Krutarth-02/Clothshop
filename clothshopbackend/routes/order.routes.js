const express = require("express");
const router = express.Router();

const {
  createOrder,
  createBuyNowOrder,
  getMyOrders,
  getOrderById,
  getWorkspaceOrders,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
} = require("../controllers/order.controller");

const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");

router.use(authMiddleware);

// Customer
router.post("/", authorizeRoles("user"), createOrder);
router.post("/buy-now", authorizeRoles("user"), createBuyNowOrder);
router.get("/my-orders", authorizeRoles("user"), getMyOrders);
router.patch("/:orderId/cancel", authorizeRoles("user"), cancelMyOrder);

// Admin
router.get(
  "/workspace/:workspaceId",
  authorizeRoles("admin"),
  getWorkspaceOrders,
);

// Super Admin
router.get("/admin/all", authorizeRoles("superadmin"), getAllOrders);

// Admin + Super Admin
router.patch(
  "/:orderId/status",
  authorizeRoles("admin", "superadmin"),
  updateOrderStatus,
);

// Individual order details
router.get(
  "/:orderId",
  authorizeRoles("user", "admin", "superadmin"),
  getOrderById,
);

module.exports = router;
