const mongoose = require("mongoose");
const Delivery = require("../models/Delivery");
const DeliveryBoy = require("../models/DeliveryBoy");
const DeliveryLocation = require("../models/DeliveryLocation");
const { getIO } = require("../config/socket");
const { canTrackDelivery, FINISHED_STATUSES, deliveryRoom } = require("../services/delivery/trackingAccess");

const MIN_UPDATE_GAP_MS = 2000; // per delivery rate limit for GPS pings
const HISTORY_GAP_MS = 10000; // keep one history point every 10s at most
const isCoordinate = (value, limit) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
const optionalNumber = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);

// RIDER: POST /api/deliveries/:id/location
const updateDeliveryLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid delivery." });
    const { latitude, longitude } = req.body;
    if (!isCoordinate(latitude, 90) || !isCoordinate(longitude, 180)) {
      return res.status(400).json({ success: false, message: "Invalid GPS coordinates." });
    }
    const rider = req.deliveryBoy;
    const delivery = await Delivery.findOne({ _id: id, workspaceId: rider.workspaceId, assignedTo: rider._id });
    if (!delivery) return res.status(404).json({ success: false, message: "Delivery not found or not assigned to you." });
    if (FINISHED_STATUSES.includes(delivery.status)) return res.status(400).json({ success: false, message: "Tracking is no longer active." });

    const now = new Date();
    const last = delivery.lastLocationUpdatedAt;
    if (last && now - last < MIN_UPDATE_GAP_MS) return res.status(429).json({ success: false, message: "Location sent too frequently." });

    const location = { latitude, longitude, accuracy: optionalNumber(req.body.accuracy), heading: optionalNumber(req.body.heading), speed: optionalNumber(req.body.speed), updatedAt: now };
    const set = { currentLocation: location, lastLocationUpdatedAt: now };
    if (!delivery.trackingStartedAt) set.trackingStartedAt = now;
    await Delivery.updateOne({ _id: delivery._id }, { $set: set });
    await DeliveryBoy.updateOne({ _id: rider._id }, { $set: { currentLocation: { type: "Point", coordinates: [longitude, latitude] } } });

    if (!last || now - last >= HISTORY_GAP_MS) {
      DeliveryLocation.create({
        workspaceId: rider.workspaceId, deliveryId: delivery._id, deliveryBoyId: rider._id,
        location: { type: "Point", coordinates: [longitude, latitude] }, accuracy: location.accuracy, speed: location.speed, heading: location.heading, recordedAt: now,
      }).catch((error) => console.error("Location history save failed:", error.message));
    }

    try { getIO().to(deliveryRoom(id)).emit("delivery:location", { deliveryId: id, location }); } catch { /* socket not ready; REST still saved it */ }
    return res.status(200).json({ success: true, message: "Location updated." });
  } catch (error) {
    return next(error);
  }
};

// CUSTOMER / RIDER / ADMIN: GET /api/deliveries/:id/tracking
const getDeliveryTracking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid delivery." });
    const delivery = await Delivery.findById(id).populate("assignedTo", "fullName phone profilePicture").populate("orderId", "orderNumber").lean();
    // Same answer for "missing" and "not yours" so ids can't be probed.
    if (!delivery || !(await canTrackDelivery(req.user, delivery))) return res.status(404).json({ success: false, message: "Delivery not found." });
    const finished = FINISHED_STATUSES.includes(delivery.status);
    const rider = delivery.assignedTo;
    return res.status(200).json({
      success: true,
      tracking: {
        deliveryId: delivery._id,
        orderNumber: delivery.orderId?.orderNumber || null,
        status: delivery.status,
        // Live location is withheld once the delivery is over.
        currentLocation: finished ? null : delivery.currentLocation || null,
        estimatedDeliveryAt: delivery.estimatedDeliveryAt || null,
        deliveryAddress: delivery.deliveryAddress || null,
        statusHistory: (delivery.statusHistory || []).map((item) => ({ _id: item._id, status: item.status, note: item.note, timestamp: item.updatedAt })),
        rider: rider ? { id: rider._id, name: rider.fullName, phone: rider.phone, profilePicture: rider.profilePicture } : null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// CUSTOMER: GET /api/deliveries/by-order/:orderId -> the delivery id for "Track order" links
const getDeliveryByOrder = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) return res.status(400).json({ success: false, message: "Invalid order." });
    const delivery = await Delivery.findOne({ orderId: req.params.orderId, customerId: req.user._id }).select("_id status").sort({ createdAt: -1 }).lean();
    if (!delivery) return res.status(404).json({ success: false, message: "No delivery for this order yet." });
    return res.status(200).json({ success: true, data: { deliveryId: delivery._id, status: delivery.status } });
  } catch (error) {
    return next(error);
  }
};

module.exports = { updateDeliveryLocation, getDeliveryTracking, getDeliveryByOrder };
