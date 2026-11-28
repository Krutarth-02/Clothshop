const User = require("../models/User");
const Workspace = require("../models/Workspace");
const Product = require("../models/Product");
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
      data: workspaces,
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
  getAllWorkspaces,
  getWorkspaceDetails,
  updateWorkspaceStatus,
  getAllProducts,
  updateProductStatus,
};
