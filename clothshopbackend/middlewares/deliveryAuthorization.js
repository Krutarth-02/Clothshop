const mongoose = require("mongoose");
const DeliveryBoy = require("../models/DeliveryBoy");
const Workspace = require("../models/Workspace");

// Derives req.user.workspaceId on the server (never trusted from the client body).
// Admins may only use a workspace they own (optionally chosen with the x-workspace-id header);
// riders get theirs from their rider profile.
const resolveDeliveryWorkspace = async (req, res, next) => {
  try {
    const { role, _id } = req.user;
    if (role === "delivery_boy") {
      const rider = await DeliveryBoy.findOne({ userId: _id }).select("workspaceId");
      if (rider) req.user.workspaceId = rider.workspaceId;
      return next();
    }
    if (role !== "admin" && role !== "super_admin") return next();
    const requested = req.headers["x-workspace-id"] || req.query.workspaceId;
    let workspace = null;
    if (requested) {
      if (!mongoose.isValidObjectId(requested)) return res.status(400).json({ success: false, message: "Invalid workspace." });
      workspace = await Workspace.findById(requested);
      if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found." });
      if (role === "admin" && String(workspace.owner) !== String(_id)) return res.status(403).json({ success: false, message: "You cannot access this workspace." });
    } else if (role === "admin") {
      workspace = await Workspace.findOne({ owner: _id, status: "active" }).sort({ createdAt: 1 });
    }
    if (!workspace) return res.status(400).json({ success: false, message: "Choose a workspace first." });
    if (workspace.status !== "active") return res.status(403).json({ success: false, message: "Workspace is suspended." });
    req.user.workspaceId = workspace._id;
    return next();
  } catch (error) {
    return next(error);
  }
};

// Admin authorization
const authorizeDeliveryAdmin = (req, res, next) => {
  if (!req.user || !["admin", "super_admin"].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

// Delivery boy authorization
const authorizeDeliveryBoy = (req, res, next) => {
  if (!req.user || req.user.role !== "delivery_boy") {
    return res.status(403).json({
      success: false,
      message: "Delivery boy access required.",
    });
  }

  next();
};

// Get authenticated rider profile
const getAuthenticatedDeliveryBoy = async (req, res, next) => {
  try {
    const rider = await DeliveryBoy.findOne({
      userId: req.user._id,
      workspaceId: req.user.workspaceId,
    });

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Delivery boy profile not found.",
      });
    }

    if (rider.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your delivery account is inactive.",
      });
    }

    req.deliveryBoy = rider;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  resolveDeliveryWorkspace,
  authorizeDeliveryAdmin,
  authorizeDeliveryBoy,
  getAuthenticatedDeliveryBoy,
};
