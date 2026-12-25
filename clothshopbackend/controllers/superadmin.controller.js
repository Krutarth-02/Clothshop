const { PLAN_IDS } = require("../config/plans");
const { withSubscription } = require("../services/subscriptionService");
const createNotification = require("../services/notificationService");
const User = require("../models/User");
const Workspace = require("../models/Workspace");
const Product = require("../models/Product");
const mongoose = require("mongoose");
const elasticClient = require("../config/elasticsearch");
const { redisClient } = require("../config/redis");
const { getIO } = require("../config/socket");
// ======================================
// 1. SUPER ADMIN DASHBOARD
// ======================================

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalWorkspaces,
      activeWorkspaces,
      suspendedWorkspaces,
      totalProducts,
      activeProducts,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "admin" }),
      Workspace.countDocuments(),
      Workspace.countDocuments({ status: "active" }),
      Workspace.countDocuments({ status: "suspended" }),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalAdmins,
        totalWorkspaces,
        activeWorkspaces,
        suspendedWorkspaces,
        totalProducts,
        activeProducts,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getSystemHealth = async (_req, res) => {
  const services = {
    database: {
      status: mongoose.connection.readyState === 1 ? "healthy" : "unavailable",
    },
    redis: { status: redisClient.isReady ? "healthy" : "unavailable" },
    elasticsearch: { status: "unavailable" },
    socket: { status: "unavailable", connectedClients: 0 },
  };
  const checks = await Promise.allSettled([
    Promise.resolve().then(() => elasticClient.ping()),
    Promise.resolve().then(() => getIO()),
  ]);
  if (checks[0].status === "fulfilled")
    services.elasticsearch.status = "healthy";
  if (checks[1].status === "fulfilled") {
    services.socket.status = "healthy";
    services.socket.connectedClients =
      checks[1].value.engine?.clientsCount || 0;
  }
  const healthy = Object.values(services).every(
    (service) => service.status === "healthy",
  );
  return res.status(200).json({
    success: true,
    data: {
      overall: healthy ? "healthy" : "degraded",
      checkedAt: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      memory: process.memoryUsage(),
      services,
    },
  });
};

// ======================================
// 2. GET ALL WORKSPACES
// ======================================

const getAllWorkspaces = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (["active", "suspended"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [workspaces, total] = await Promise.all([
      Workspace.find(filter)
        .populate("owner", "fullName email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Workspace.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: workspaces.map(withSubscription),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 3. GET SINGLE WORKSPACE
// ======================================

const getWorkspaceDetails = async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId).populate(
      "owner",
      "fullName email phone",
    );

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    const [totalProducts, activeProducts] = await Promise.all([
      Product.countDocuments({ workspace: workspace._id }),
      Product.countDocuments({
        workspace: workspace._id,
        isActive: true,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        workspace,
        statistics: {
          totalProducts,
          activeProducts,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// ======================================
// SWITCH A WORKSPACE'S SUBSCRIPTION PLAN
// ======================================

const updateWorkspaceSubscription = async (req, res) => {
  try {
    const { plan, expiresAt, durationDays, billingCycle } = req.body;
    const fail = (message) => res.status(400).json({ success: false, message });

    if (!PLAN_IDS.includes(plan)) return fail("Choose a valid plan.");
    if (billingCycle !== undefined && billingCycle !== null && !["monthly", "yearly"].includes(billingCycle)) return fail("Billing cycle must be monthly or yearly.");

    // expiresAt: a date, or null/empty for "no expiry". durationDays is a shortcut for "from today".
    let expiry = null;
    if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "") {
      expiry = new Date(expiresAt);
      if (Number.isNaN(expiry.getTime())) return fail("Expiry date is not valid.");
    } else if (durationDays !== undefined && durationDays !== null && durationDays !== "") {
      const days = Number(durationDays);
      if (!Number.isInteger(days) || days < 1 || days > 3650) return fail("Duration must be between 1 and 3650 days.");
      expiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }

    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found" });

    workspace.set("subscription", {
      plan,
      billingCycle: billingCycle || undefined,
      startedAt: new Date(),
      expiresAt: expiry || undefined,
      updatedBy: req.user._id,
    });
    await workspace.save();

    const resolved = withSubscription(workspace).subscription;
    createNotification({
      recipient: workspace.owner,
      actor: req.user._id,
      workspace: workspace._id,
      type: "workspace",
      title: "Your plan was updated",
      message: resolved.status === "expired"
        ? `Your ${resolved.planName} plan has expired.`
        : `Your store is now on the ${resolved.planName} plan${resolved.expiresAt ? ` until ${resolved.expiresAt.toLocaleDateString("en-IN")}` : ""}.`,
      data: { link: "/admin/m/billing-current-plan" },
    }).catch((error) => console.error("Plan notification failed:", error.message));

    return res.status(200).json({ success: true, message: `Plan set to ${resolved.planName}.`, data: withSubscription(workspace) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. SUSPEND / ACTIVATE WORKSPACE
// ======================================

const updateWorkspaceStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["active", "suspended"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace status",
      });
    }

    const workspace = await Workspace.findByIdAndUpdate(
      req.params.workspaceId,
      { $set: { status } },
      { new: true, runValidators: true },
    );

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found",
      });
    }

    res.status(200).json({
      success: true,
      message: `Workspace ${status} successfully`,
      data: workspace,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 5. GET ALL PRODUCTS
// ======================================

const getAllProducts = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.workspaceId) {
      filter.workspace = req.query.workspaceId;
    }

    if (req.query.status === "active") {
      filter.isActive = true;
    }

    if (req.query.status === "inactive") {
      filter.isActive = false;
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("workspace", "name slug status")
        .populate("createdBy", "fullName email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 6. ACTIVATE / DEACTIVATE PRODUCT
// ======================================

const updateProductStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.productId,
      { $set: { isActive } },
      { new: true, runValidators: true },
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: `Product ${isActive ? "activated" : "deactivated"} successfully`,
      data: product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getDashboardStats,
  getSystemHealth,
  getAllWorkspaces,
  getWorkspaceDetails,
  updateWorkspaceStatus,
  updateWorkspaceSubscription,
  getAllProducts,
  updateProductStatus,
};
