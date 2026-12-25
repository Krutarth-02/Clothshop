const express = require("express");

const authMiddleware = require("../middlewares/auth.middleware");

const {
  authorizeDeliveryAdmin,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  resolveDeliveryWorkspace,
} = require("../middlewares/deliveryAuthorization");

const { updateDeliveryLocation, getDeliveryTracking, getDeliveryByOrder } = require("../controllers/deliveryTracking.controller");

const {
  assignDelivery,
  getAllDeliveries,
  getMyDeliveries,
  acceptDelivery,
  updateDeliveryStatus,
  completeDelivery,
  failDelivery,
  getMyDeliveryDetails,
} = require("../controllers/delivery.controller");

const { requireFeature } = require("../middlewares/subscription.middleware");
const router = express.Router();
const protect = [authMiddleware, resolveDeliveryWorkspace];

// Admin
router.get("/", protect, authorizeDeliveryAdmin, requireFeature("basicDelivery"), getAllDeliveries);

router.post("/assign", protect, authorizeDeliveryAdmin, requireFeature("basicDelivery"), assignDelivery);

// Live tracking
router.get("/by-order/:orderId", protect, getDeliveryByOrder);
router.get("/:id/tracking", protect, getDeliveryTracking);
router.post("/:id/location", protect, authorizeDeliveryBoy, getAuthenticatedDeliveryBoy, updateDeliveryLocation);

// Delivery boy
router.get(
  "/my-deliveries",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  getMyDeliveries,
);

router.get("/my-deliveries/:id", protect, authorizeDeliveryBoy, getAuthenticatedDeliveryBoy, getMyDeliveryDetails);

router.patch(
  "/:id/accept",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  acceptDelivery,
);

router.patch(
  "/:id/status",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  updateDeliveryStatus,
);

router.patch(
  "/:id/complete",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  completeDelivery,
);

router.patch(
  "/:id/fail",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  failDelivery,
);

module.exports = router;
