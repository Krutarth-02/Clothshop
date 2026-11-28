const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Order = require("../models/Order");
const Workspace = require("../models/Workspace");

// ======================================
// 1. MY PAYMENTS
// ======================================

const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      user: req.user._id,
    })
      .populate("order", "orderNumber totalAmount orderStatus")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 2. SINGLE PAYMENT
// ======================================

const getPaymentById = async (req, res) => {
  try {
    const filter = {
      _id: req.params.paymentId,
    };

    if (req.user.role === "user") {
      filter.user = req.user._id;
    }

    if (req.user.role === "admin") {
      const workspaces = await Workspace.find({
        owner: req.user._id,
      }).select("_id");

      filter.workspace = {
        $in: workspaces.map((item) => item._id),
      };
    }

    const payment = await Payment.findOne(filter).populate(
      "order",
      "orderNumber totalAmount orderStatus",
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 3. ADMIN WORKSPACE PAYMENTS
// ======================================

const getWorkspacePayments = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      owner: req.user._id,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Workspace access denied",
      });
    }

    const payments = await Payment.find({
      workspace: workspaceId,
    })
      .populate("user", "fullName email")
      .populate("order", "orderNumber")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 4. SUPERADMIN ALL PAYMENTS
// ======================================

const getAllPayments = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) {
      filter.paymentStatus = req.query.status;
    }

    if (req.query.workspaceId) {
      filter.workspace = req.query.workspaceId;
    }

    const payments = await Payment.find(filter)
      .populate("user", "fullName email")
      .populate("workspace", "name")
      .populate("order", "orderNumber totalAmount")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 5. PAYMENT SUMMARY
// ======================================

const getPaymentStats = async (req, res) => {
  try {
    const match = {};

    if (req.user.role === "admin") {
      const workspaces = await Workspace.find({
        owner: req.user._id,
      }).select("_id");

      match.workspace = {
        $in: workspaces.map((item) => item._id),
      };
    }

    const stats = await Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          amount: { $sum: "$amount" },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 6. PAYMENT WEBHOOK PLACEHOLDER
// ======================================

// Implement this using your payment gateway's
// signature verification and raw request body.
// Never call this from a normal frontend request.

const paymentWebhook = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: "Configure and verify your payment gateway webhook first",
  });
};

module.exports = {
  getMyPayments,
  getPaymentById,
  getWorkspacePayments,
  getAllPayments,
  getPaymentStats,
  getPaymentStats,
  paymentWebhook,
};
