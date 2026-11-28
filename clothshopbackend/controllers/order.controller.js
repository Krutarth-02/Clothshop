const mongoose = require("mongoose");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Workspace = require("../models/Workspace");
const Payment = require("../models/Payment");

// ======================================
// 1. CREATE ORDER
// ======================================

const createOrder = async (req, res) => {
  try {
    const { workspaceId, shippingAddress, paymentMethod } = req.body;

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

    if (!["COD", "ONLINE"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.addressLine ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address is required",
      });
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      status: "active",
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not available",
      });
    }

    const cart = await Cart.findOne({
      user: req.user._id,
    });

    if (!cart || !cart.items.length) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    const cartItems = cart.items.filter(
      (item) => item.product && item.product.toString(),
    );

    const productIds = cartItems.map((item) => item.product);

    const products = await Product.find({
      _id: { $in: productIds },
      workspace: workspaceId,
      isActive: { $ne: false },
    });

    const productMap = new Map(
      products.map((product) => [product._id.toString(), product]),
    );

    const selectedItems = cartItems.filter((item) =>
      productMap.has(item.product.toString()),
    );

    if (!selectedItems.length) {
      return res.status(400).json({
        success: false,
        message: "No valid products found for this workspace",
      });
    }

    const orderItems = [];

    for (const item of selectedItems) {
      const product = productMap.get(item.product.toString());

      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid product quantity",
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `${product.name} has insufficient stock`,
        });
      }

      orderItems.push({
        product: product._id,
        productName: product.name,
        productImage: product.image || "",
        price: product.price,
        quantity: item.quantity,
        subtotal: product.price * item.quantity,
      });
    }

    const subtotal = orderItems.reduce(
      (total, item) => total + item.subtotal,
      0,
    );

    const shippingFee = 0;
    const discount = 0;
    const totalAmount = subtotal + shippingFee - discount;

    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      workspace: workspaceId,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingFee,
      discount,
      totalAmount,
      paymentMethod,
      paymentStatus: "pending",
      orderStatus: "pending",
    });

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      workspace: workspaceId,
      amount: totalAmount,
      paymentMethod: paymentMethod === "COD" ? "COD" : "RAZORPAY",
      paymentStatus: "pending",
    });

    // Remove only this workspace's products from cart
    const orderedProductIds = selectedItems.map((item) =>
      item.product.toString(),
    );

    cart.items = cart.items.filter(
      (item) => !orderedProductIds.includes(item.product.toString()),
    );

    await cart.save();

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: {
        order,
        payment,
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
// 2. GET MY ORDERS
// ======================================

const getMyOrders = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {
      user: req.user._id,
    };

    if (req.query.status) {
      filter.orderStatus = req.query.status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("workspace", "name logo")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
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
// 3. GET SINGLE ORDER
// ======================================

const getOrderById = async (req, res) => {
  try {
    const filter = {
      _id: req.params.orderId,
    };

    if (req.user.role === "user") {
      filter.user = req.user._id;
    }

    if (req.user.role === "admin") {
      const ownedWorkspaces = await Workspace.find({
        owner: req.user._id,
      }).select("_id");

      filter.workspace = {
        $in: ownedWorkspaces.map((w) => w._id),
      };
    }

    const order = await Order.findOne(filter)
      .populate("user", "fullName email phone")
      .populate("workspace", "name");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 4. ADMIN GET WORKSPACE ORDERS
// ======================================

const getWorkspaceOrders = async (req, res) => {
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
        message: "You cannot access this workspace",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {
      workspace: workspaceId,
    };

    if (req.query.status) {
      filter.orderStatus = req.query.status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "fullName email phone")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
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
// 5. SUPERADMIN GET ALL ORDERS
// ======================================

const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {};

    if (req.query.status) {
      filter.orderStatus = req.query.status;
    }

    if (req.query.paymentStatus) {
      filter.paymentStatus = req.query.paymentStatus;
    }

    if (req.query.workspaceId) {
      filter.workspace = req.query.workspaceId;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "fullName email")
        .populate("workspace", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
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
// 6. UPDATE ORDER STATUS
// ======================================

const updateOrderStatus = async (req, res) => {
  try {
    const { status, trackingNumber } = req.body;

    const allowedStatuses = [
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const filter = {
      _id: req.params.orderId,
    };

    if (req.user.role === "admin") {
      const ownedWorkspaces = await Workspace.find({
        owner: req.user._id,
      }).select("_id");

      filter.workspace = {
        $in: ownedWorkspaces.map((w) => w._id),
      };
    }

    const order = await Order.findOne(filter);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (["delivered", "cancelled"].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "This order is already in a final state",
      });
    }

    if (status === "delivered" && order.paymentMethod === "COD") {
      // COD can be marked paid only after actual collection.
      // Confirm collection before using this status.
      if (order.paymentStatus !== "paid") {
        return res.status(400).json({
          success: false,
          message: "Confirm COD collection before delivery",
        });
      }
    }

    if (status === "cancelled" && order.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "Paid orders need a refund process before cancellation",
      });
    }

    order.orderStatus = status;

    if (trackingNumber !== undefined && status === "shipped") {
      order.trackingNumber = trackingNumber;
    }

    if (status === "delivered") {
      order.deliveredAt = new Date();
    }

    if (status === "cancelled") {
      order.cancelledAt = new Date();
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: "Order status updated",
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 7. CUSTOMER CANCEL ORDER
// ======================================

const cancelMyOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.orderId,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (
      !["pending", "confirmed"].includes(order.orderStatus) ||
      order.paymentStatus === "paid"
    ) {
      return res.status(400).json({
        success: false,
        message: "This order cannot be cancelled directly",
      });
    }

    order.orderStatus = "cancelled";
    order.cancelledAt = new Date();

    await order.save();

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getWorkspaceOrders,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
};
