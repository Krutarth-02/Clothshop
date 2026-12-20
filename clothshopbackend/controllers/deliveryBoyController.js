const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const DeliveryBoy = require("../models/DeliveryBoy");
const Delivery = require("../models/Delivery");

const getWorkspaceId = (req) => req.user.workspaceId;

const getDeliveryBoy = async (id, workspaceId) => {
  return DeliveryBoy.findOne({
    _id: id,
    workspaceId,
  });
};

// 1. CREATE DELIVERY BOY
// Either link an existing delivery_boy account (userId) or create the account and the rider profile together
// (fullName, email, phone, password). The workspace always comes from the authenticated admin.
const createDeliveryBoy = async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const { userId, employeeId, vehicle, drivingLicense, workingHours } = req.body;
    let user;
    let createdUser = false;

    if (userId) {
      if (!mongoose.isValidObjectId(userId)) return res.status(400).json({ success: false, message: "Valid userId is required." });
      user = await User.findById(userId);
      if (!user) return res.status(404).json({ success: false, message: "User not found." });
      if (user.role !== "delivery_boy") return res.status(400).json({ success: false, message: "User must have delivery_boy role." });
      const elsewhere = await DeliveryBoy.findOne({ userId, workspaceId: { $ne: workspaceId } }).select("_id");
      if (elsewhere) return res.status(409).json({ success: false, message: "This rider already works for another workspace." });
    } else {
      const fullName = String(req.body.fullName || "").trim();
      const email = String(req.body.email || "").trim().toLowerCase();
      const phone = String(req.body.phone || "").trim();
      const password = String(req.body.password || "");
      if (fullName.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || !/^[6-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ success: false, message: "Enter a name, a valid email and a 10-digit Indian mobile number." });
      }
      if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({ success: false, message: "Password must be 8 to 72 characters." });
      }
      if (await User.findOne({ email }).collation({ locale: "en", strength: 2 }).select("_id")) {
        return res.status(409).json({ success: false, message: "An account with this email already exists." });
      }
      user = await User.create({ fullName, email, phone, password: await bcrypt.hash(password, 10), role: "delivery_boy", isOtpVerified: true });
      createdUser = true;
    }

    if (await DeliveryBoy.findOne({ workspaceId, userId: user._id }).select("_id")) {
      return res.status(409).json({ success: false, message: "Delivery boy already registered." });
    }
    if (!user.phone || !/^[6-9]\d{9}$/.test(String(user.phone))) {
      if (createdUser) await User.deleteOne({ _id: user._id });
      return res.status(400).json({ success: false, message: "A valid 10-digit phone number is required." });
    }

    let rider;
    try {
      rider = await DeliveryBoy.create({
        workspaceId, userId: user._id, employeeId: employeeId || undefined, fullName: user.fullName, email: user.email,
        phone: user.phone, profilePicture: user.image || null, vehicle, drivingLicense, workingHours,
      });
    } catch (error) {
      if (createdUser) await User.deleteOne({ _id: user._id }); // don't leave an orphan login behind
      throw error;
    }
    return res.status(201).json({ success: true, message: "Delivery boy registered successfully.", data: rider });
  } catch (error) {
    next(error);
  }
};

// RIDER: GET/PUT /api/delivery-boys/me
const getMyRiderProfile = async (req, res) => res.status(200).json({ success: true, data: req.deliveryBoy });

const updateMyRiderProfile = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;
    const phone = req.body.phone === undefined ? rider.phone : String(req.body.phone).trim();
    if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ success: false, message: "Enter a valid 10-digit mobile number." });
    rider.phone = phone;
    if (req.body.fullName !== undefined) {
      const fullName = String(req.body.fullName).trim();
      if (fullName.length < 2) return res.status(400).json({ success: false, message: "Enter your full name." });
      rider.fullName = fullName;
    }
    await rider.save();
    await User.updateOne({ _id: rider.userId }, { $set: { phone: rider.phone, fullName: rider.fullName } });
    return res.status(200).json({ success: true, data: rider });
  } catch (error) {
    return next(error);
  }
};

// 2. GET ALL DELIVERY BOYS
const getAllDeliveryBoys = async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);

    const { search, status, availability, page = 1, limit = 10 } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(limit) || 10));

    const filter = { workspaceId };

    if (status) {
      filter.status = status;
    }

    if (availability) {
      filter.availability = availability;
    }

    if (search) {
      const safeSearch = String(search).slice(0, 80);

      filter.$or = [
        {
          fullName: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          phone: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          employeeId: {
            $regex: safeSearch,
            $options: "i",
          },
        },
      ];
    }

    const [riders, total] = await Promise.all([
      DeliveryBoy.find(filter)
        .populate("userId", "fullName email role")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * limitNumber)
        .limit(limitNumber)
        .lean(),

      DeliveryBoy.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: riders,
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

// 3. GET SINGLE DELIVERY BOY
const getSingleDeliveryBoy = async (req, res, next) => {
  try {
    const rider = await getDeliveryBoy(req.params.id, getWorkspaceId(req));

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Delivery boy not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: rider,
    });
  } catch (error) {
    next(error);
  }
};

// 4. UPDATE DELIVERY BOY
const updateDeliveryBoy = async (req, res, next) => {
  try {
    const rider = await getDeliveryBoy(req.params.id, getWorkspaceId(req));

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Delivery boy not found.",
      });
    }

    const allowedFields = [
      "employeeId",
      "vehicle",
      "drivingLicense",
      "workingHours",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        rider[field] = req.body[field];
      }
    }

    await rider.save();

    return res.status(200).json({
      success: true,
      message: "Delivery boy updated successfully.",
      data: rider,
    });
  } catch (error) {
    next(error);
  }
};

// 5. DEACTIVATE DELIVERY BOY
const deleteDeliveryBoy = async (req, res, next) => {
  try {
    const rider = await getDeliveryBoy(req.params.id, getWorkspaceId(req));

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Delivery boy not found.",
      });
    }

    const activeDeliveries = await Delivery.countDocuments({
      workspaceId: getWorkspaceId(req),
      assignedTo: rider._id,
      status: {
        $in: [
          "assigned",
          "accepted",
          "pickup_started",
          "picked_up",
          "in_transit",
          "out_for_delivery",
        ],
      },
    });

    if (activeDeliveries > 0) {
      return res.status(409).json({
        success: false,
        message: "Rider has active deliveries. Reassign them first.",
      });
    }

    rider.status = "inactive";
    rider.availability = "offline";

    await rider.save();

    return res.status(200).json({
      success: true,
      message: "Delivery boy deactivated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// 6. UPDATE RIDER AVAILABILITY
const updateRiderAvailability = async (req, res, next) => {
  try {
    const rider = await getDeliveryBoy(req.params.id, getWorkspaceId(req));

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Delivery boy not found.",
      });
    }

    const { availability } = req.body;

    const allowed = ["online", "offline"];

    if (!allowed.includes(availability)) {
      return res.status(400).json({
        success: false,
        message: "Invalid availability.",
      });
    }

    if (rider.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Inactive rider cannot change availability.",
      });
    }

    if (availability === "offline" && rider.availability === "busy") {
      return res.status(409).json({
        success: false,
        message: "Complete or reassign active deliveries first.",
      });
    }

    rider.availability = availability;
    rider.lastActiveAt = new Date();

    await rider.save();

    return res.status(200).json({
      success: true,
      message: "Availability updated.",
      data: {
        availability: rider.availability,
      },
    });
  } catch (error) {
    next(error);
  }
};

// 7. DELIVERY BOY DASHBOARD
const getRiderDashboard = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const workspaceId = rider.workspaceId;

    const activeStatuses = [
      "assigned",
      "accepted",
      "pickup_started",
      "picked_up",
      "in_transit",
      "out_for_delivery",
    ];

    const [activeDeliveries, completedDeliveries, failedDeliveries] =
      await Promise.all([
        Delivery.countDocuments({
          workspaceId,
          assignedTo: rider._id,
          status: { $in: activeStatuses },
        }),

        Delivery.countDocuments({
          workspaceId,
          assignedTo: rider._id,
          status: "delivered",
        }),

        Delivery.countDocuments({
          workspaceId,
          assignedTo: rider._id,
          status: "failed",
        }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        rider: {
          name: rider.fullName,
          availability: rider.availability,
          status: rider.status,
        },
        statistics: {
          activeDeliveries,
          completedDeliveries,
          failedDeliveries,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// 8. RIDER DELIVERY HISTORY
const getRiderDeliveryHistory = async (req, res, next) => {
  try {
    const rider = req.deliveryBoy;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const deliveries = await Delivery.find({
      workspaceId: rider.workspaceId,
      assignedTo: rider._id,
      status: {
        $in: ["delivered", "failed", "cancelled"],
      },
    })
      .populate("orderId")
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      data: deliveries,
      pagination: {
        page,
        limit,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyRiderProfile,
  updateMyRiderProfile,
  createDeliveryBoy,
  getAllDeliveryBoys,
  getSingleDeliveryBoy,
  updateDeliveryBoy,
  deleteDeliveryBoy,
  updateRiderAvailability,
  getRiderDashboard,
  getRiderDeliveryHistory,
};
