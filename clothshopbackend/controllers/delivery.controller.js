const mongoose = require("mongoose");
const crypto = require("crypto");

const Delivery = require("../models/Delivery");
const DeliveryBoy = require("../models/DeliveryBoy");
const Order = require("../models/Order");
const createNotification = require("../services/notificationService");

const {
  generateDeliveryOTP,
  hashDeliveryOTP,
  addStatusHistory,
} = require("../utils/deliveryHelpers");

const ACTIVE_DELIVERY_STATUSES = [
  "assigned",
  "accepted",
  "pickup_started",
  "picked_up",
  "in_transit",
  "out_for_delivery",
];

// ADMIN: ASSIGN RIDER
const assignDelivery = async (req, res, next) => {
  try {
    const workspaceId = req.user.workspaceId;

    const { deliveryId, deliveryBoyId } = req.body;

    if (
      !mongoose.isValidObjectId(deliveryId) ||
      !mongoose.isValidObjectId(deliveryBoyId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery or rider ID.",
      });
    }

    const delivery = await Delivery.findOne({
      _id: deliveryId,
      workspaceId,
      deliveryMode: "own",
      status: { $in: ["pending", "searching"] },
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Available delivery not found.",
      });
    }

    const rider = await DeliveryBoy.findOne({
      _id: deliveryBoyId,
      workspaceId,
      status: "active",
      availability: "online",
    });

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Available delivery boy not found.",
      });
    }

    // Ensure rider has no active delivery.
    const existingDelivery = await Delivery.findOne({
      workspaceId,
      assignedTo: rider._id,
      status: { $in: ACTIVE_DELIVERY_STATUSES },
    });

    if (existingDelivery) {
      return res.status(409).json({
        success: false,
        message: "Rider already has an active delivery.",
      });
    }

    // Atomic assignment to avoid double assignment.
    const updatedDelivery = await Delivery.findOneAndUpdate(
      {
        _id: delivery._id,
        workspaceId,
        status: { $in: ["pending", "searching"] },
        assignedTo: null,
      },
      {
        $set: {
          assignedTo: rider._id,
          assignedAt: new Date(),
          status: "assigned",
        },

        $push: {
          statusHistory: {
            status: "assigned",
            updatedBy: req.user._id,
            note: "Delivery assigned by admin",
            updatedAt: new Date(),
          },
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedDelivery) {
      return res.status(409).json({
        success: false,
        message: "Delivery was already assigned or updated.",
      });
    }

    // Mark rider busy.
    await DeliveryBoy.updateOne(
      {
        _id: rider._id,
        availability: "online",
      },
      {
        $set: {
          availability: "busy",
        },
        $inc: {
          totalAssignedDeliveries: 1,
        },
      },
    );

    // Tell the rider about the new job (saved + pushed live over the socket to their bell).
    createNotification({
      recipient: rider.userId,
      actor: req.user._id,
      workspace: workspaceId,
      type: "order",
      title: "New delivery assigned",
      message: `Delivery ${updatedDelivery.deliveryNumber || ""} has been assigned to you${updatedDelivery.deliveryAddress?.city ? ` (${updatedDelivery.deliveryAddress.city})` : ""}.`.replace("  ", " "),
      data: { deliveryId: String(updatedDelivery._id), link: `/delivery-boy/deliveries/${updatedDelivery._id}` },
      dedupeKey: `delivery-assigned-${updatedDelivery._id}-${rider._id}`,
    }).catch((error) => console.error("Rider assignment notification failed:", error.message));

    return res.status(200).json({
      success: true,
      message: "Delivery assigned successfully.",
      data: updatedDelivery,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: GET ALL DELIVERIES
const getAllDeliveries = async (req, res, next) => {
  try {
    const workspaceId = req.user.workspaceId;

    const { status, page = 1, limit = 10 } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(limit) || 10));

    const filter = { workspaceId };

    if (status) {
      filter.status = status;
    }

    const [deliveries, total] = await Promise.all([
      Delivery.find(filter)
        .populate("orderId")
        .populate("assignedTo", "fullName phone")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * limitNumber)
        .limit(limitNumber),

      Delivery.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: deliveries,
      pagination: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      },
    });
  } catch (error) {
    next(error);
  }
};

// RIDER: GET ASSIGNED DELIVERIES
const getMyDeliveries = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const deliveries = await Delivery.find({
      workspaceId: rider.workspaceId,
      assignedTo: rider._id,
      status: { $in: ACTIVE_DELIVERY_STATUSES },
    })
      .populate("orderId")
      .sort({ assignedAt: -1 });

    return res.status(200).json({
      success: true,
      data: deliveries,
    });
  } catch (error) {
    next(error);
  }
};

// RIDER: ACCEPT DELIVERY
const acceptDelivery = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const delivery = await Delivery.findOneAndUpdate(
      {
        _id: req.params.id,
        workspaceId: rider.workspaceId,
        assignedTo: rider._id,
        status: "assigned",
      },
      {
        $set: {
          status: "accepted",
        },

        $push: {
          statusHistory: {
            status: "accepted",
            updatedBy: req.user._id,
            note: "Rider accepted delivery",
          },
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Assigned delivery not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Delivery accepted.",
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
};

// RIDER: UPDATE DELIVERY STATUS
const updateDeliveryStatus = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const { status, note } = req.body;

    const allowedTransitions = {
      accepted: ["pickup_started"],
      pickup_started: ["picked_up"],
      picked_up: ["in_transit"],
      in_transit: ["out_for_delivery"],
    };

    const delivery = await Delivery.findOne({
      _id: req.params.id,
      workspaceId: rider.workspaceId,
      assignedTo: rider._id,
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found.",
      });
    }

    if (!allowedTransitions[delivery.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${delivery.status} to ${status}.`,
      });
    }

    // Generate OTP when shipment is out for delivery.
    let generatedOTP = null;

    if (status === "out_for_delivery") {
      generatedOTP = generateDeliveryOTP();

      delivery.deliveryOtp = {
        hash: hashDeliveryOTP(generatedOTP),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
      };
    }

    if (status === "picked_up") {
      delivery.pickedUpAt = new Date();
    }

    addStatusHistory(delivery, status, req.user._id, note || "");

    await delivery.save();

    // The delivery code goes to the customer (who hands it to the rider), not to the rider.
    if (generatedOTP) {
      createNotification({
        recipient: delivery.customerId, workspace: delivery.workspaceId, type: "order", title: "Your delivery code",
        message: `Your order is out for delivery. Give this code to the rider when it arrives: ${generatedOTP}`,
        data: { deliveryId: String(delivery._id) }, dedupeKey: `delivery-otp-${delivery._id}-${Date.now()}`,
      }).catch((error) => console.error("Delivery code notification failed:", error.message));
    }

    return res.status(200).json({
      success: true,
      message: "Delivery status updated.",
      data: delivery,
      // Dev/testing convenience only; never exposed in production.
      ...(generatedOTP && process.env.NODE_ENV !== "production" && { otp: generatedOTP }),
    });
  } catch (error) {
    next(error);
  }
};

// RIDER: COMPLETE DELIVERY USING OTP
const completeDelivery = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const { otp, receiverName, imageUrl } = req.body;

    const delivery = await Delivery.findOne({
      _id: req.params.id,
      workspaceId: rider.workspaceId,
      assignedTo: rider._id,
      status: "out_for_delivery",
    }).select("+deliveryOtp.hash");

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Active delivery not found.",
      });
    }

    if (!delivery.deliveryOtp?.hash) {
      return res.status(400).json({
        success: false,
        message: "Delivery OTP not generated.",
      });
    }

    if (
      !delivery.deliveryOtp.expiresAt ||
      delivery.deliveryOtp.expiresAt < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Delivery OTP has expired.",
      });
    }

    if (delivery.deliveryOtp.attempts >= 5) {
      return res.status(429).json({
        success: false,
        message: "Maximum OTP attempts exceeded.",
      });
    }

    const valid = crypto.timingSafeEqual(
      Buffer.from(hashDeliveryOTP(otp || ""), "hex"),
      Buffer.from(delivery.deliveryOtp.hash, "hex"),
    );

    if (!valid) {
      delivery.deliveryOtp.attempts += 1;
      await delivery.save();

      return res.status(400).json({
        success: false,
        message: "Invalid delivery OTP.",
      });
    }

    delivery.deliveryOtp.verifiedAt = new Date();

    delivery.proofOfDelivery = {
      receiverName,
      imageUrl,
      deliveredAt: new Date(),
    };

    delivery.deliveredAt = new Date();

    addStatusHistory(
      delivery,
      "delivered",
      req.user._id,
      "Delivery completed using customer OTP",
    );

    await delivery.save();

    // Update rider statistics and availability.
    await DeliveryBoy.updateOne(
      {
        _id: rider._id,
        workspaceId: rider.workspaceId,
      },
      {
        $set: {
          availability: "online",
        },
        $inc: {
          totalCompletedDeliveries: 1,
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "Delivery completed successfully.",
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
};

// RIDER: REPORT FAILED DELIVERY
const failDelivery = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const { reason, description } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Failure reason is required.",
      });
    }

    const delivery = await Delivery.findOne({
      _id: req.params.id,
      workspaceId: rider.workspaceId,
      assignedTo: rider._id,
      status: {
        $in: [
          "accepted",
          "pickup_started",
          "picked_up",
          "in_transit",
          "out_for_delivery",
        ],
      },
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Active delivery not found.",
      });
    }

    delivery.failure = {
      reason,
      description,
      failedAt: new Date(),
      failedBy: req.user._id,
    };

    addStatusHistory(delivery, "failed", req.user._id, reason);

    await delivery.save();

    await DeliveryBoy.updateOne(
      {
        _id: rider._id,
        workspaceId: rider.workspaceId,
      },
      {
        $set: {
          availability: "online",
        },
        $inc: {
          totalFailedDeliveries: 1,
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "Delivery marked as failed.",
      data: delivery,
    });
  } catch (error) {
    next(error);
  }
};

// RIDER: GET ONE ASSIGNED DELIVERY
const getMyDeliveryDetails = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid delivery." });
    const delivery = await Delivery.findOne({ _id: req.params.id, workspaceId: rider.workspaceId, assignedTo: rider._id }).populate("orderId", "orderNumber items totalAmount paymentMethod paymentStatus");
    if (!delivery) return res.status(404).json({ success: false, message: "Delivery not found." });
    return res.status(200).json({ success: true, data: delivery });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyDeliveryDetails,
  assignDelivery,
  getAllDeliveries,
  getMyDeliveries,
  acceptDelivery,
  updateDeliveryStatus,
  completeDelivery,
  failDelivery,
};
