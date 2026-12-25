const express = require("express");

const authMiddleware = require("../middlewares/auth.middleware");

const {
  authorizeDeliveryAdmin,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  resolveDeliveryWorkspace,
} = require("../middlewares/deliveryAuthorization");

const {
  createDeliveryBoy,
  getAllDeliveryBoys,
  getSingleDeliveryBoy,
  updateDeliveryBoy,
  deleteDeliveryBoy,
  updateRiderAvailability,
  getRiderDashboard,
  getRiderDeliveryHistory,
  getMyRiderProfile,
  updateMyRiderProfile,
} = require("../controllers/deliveryBoyController");

const { requireFeature } = require("../middlewares/subscription.middleware");
const router = express.Router();
const protect = [authMiddleware, resolveDeliveryWorkspace];

// Admin routes
router.post("/", protect, authorizeDeliveryAdmin, requireFeature("ownDelivery"), createDeliveryBoy);

router.get("/", protect, authorizeDeliveryAdmin, requireFeature("basicDelivery"), getAllDeliveryBoys);

// Rider self-service (must stay above "/:id")
router.get("/me", protect, authorizeDeliveryBoy, getAuthenticatedDeliveryBoy, getMyRiderProfile);
router.put("/me", protect, authorizeDeliveryBoy, getAuthenticatedDeliveryBoy, updateMyRiderProfile);

router.patch("/me/availability", protect, authorizeDeliveryBoy, getAuthenticatedDeliveryBoy, (req, _res, next) => { req.params.id = String(req.deliveryBoy._id); next(); }, updateRiderAvailability);

router.get("/:id", protect, authorizeDeliveryAdmin, requireFeature("basicDelivery"), getSingleDeliveryBoy);

router.put("/:id", protect, authorizeDeliveryAdmin, requireFeature("ownDelivery"), updateDeliveryBoy);

router.delete("/:id", protect, authorizeDeliveryAdmin, requireFeature("ownDelivery"), deleteDeliveryBoy);

router.patch(
  "/:id/availability",
  protect,
  authorizeDeliveryAdmin,
  updateRiderAvailability,
);

// Delivery boy routes
router.get(
  "/me/dashboard",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  getRiderDashboard,
);

router.get(
  "/me/history",
  protect,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
  getRiderDeliveryHistory,
);

module.exports = router;
