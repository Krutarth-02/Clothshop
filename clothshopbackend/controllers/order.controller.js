const mongoose = require("mongoose");
const createDeliveryForOrder = require("../services/delivery/createDeliveryForOrder");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Workspace = require("../models/Workspace");
const Payment = require("../models/Payment");
const createNotification = require("../services/notificationService");
const { queueWhatsAppOrderMessage } = require("../services/whatsappOrder.service");
const { addOrderJob } = require("../queues/orderQueue");
const { indexProduct } = require("../services/elasticsearchService");
const { clearProductSearchCache } = require("../services/redisService");

const restoreReservedStock = async (reserved) => {
  await Promise.all(reserved.map(({ productId, quantity }) =>
    Product.updateOne({ _id: productId }, { $inc: { stock: quantity } }).catch((error) => {
      console.error("Could not restore stock after order failure:", error.message);
    }),
  ));
};

const returnOrderStock = async (order) => {
  await restoreReservedStock(order.items.map((item) => ({ productId: item.product, quantity: item.quantity })));
};

const notifyOrderCreated = async (order, buyer, workspace, whatsappOptIn) => {
  const customerName = order.shippingAddress?.fullName || "A customer";
  const notifications = [
    { recipient: workspace.owner, actor: buyer, title: "New order received", message: `${customerName} placed order ${order.orderNumber} for ${formatOrderAmount(order.totalAmount)}.`, link: "/admin/orders" },
    { recipient: buyer, actor: workspace.owner, title: "Order placed", message: `Your order ${order.orderNumber} has been placed successfully.`, link: "/profile?section=orders" },
  ];
  await Promise.all(notifications.map(async ({ recipient, actor, title, message, link }) => {
    try {
      await createNotification({ recipient, actor, workspace: workspace._id, type: "order", title, message, data: { orderId: order._id, orderNumber: order.orderNumber, link } });
    } catch (error) {
      console.error("Order notification could not be saved:", error.message);
    }
  }));
  await queueWhatsAppOrderMessage(order, buyer, whatsappOptIn);
};

const formatOrderAmount = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const refreshProductSearch = async (products) => {
  try {
    await Promise.all(products.map((product) => indexProduct(product)));
    await clearProductSearchCache();
  } catch (error) {
    console.error("Product inventory search sync failed:", error.message);
  }
};

// ======================================
// 1. CREATE ORDER
// ======================================

const createOrder = async (req, res) => {
  const reservedStock = [];
  let createdOrder = null;
  let createdPayment = null;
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

      if (!Number.isInteger(product.stock) || product.stock < item.quantity) {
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

    const reservedProducts = [];
    for (const item of orderItems) {
      const reservedProduct = await Product.findOneAndUpdate(
        { _id: item.product, workspace: workspaceId, isActive: { $ne: false }, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true },
      );
      if (!reservedProduct) {
        await restoreReservedStock(reservedStock);
        return res.status(409).json({ success: false, message: `${item.productName} stock changed. Refresh your cart and try again.` });
      }
      reservedStock.push({ productId: reservedProduct._id, quantity: item.quantity });
      item.price = reservedProduct.price;
      item.subtotal = reservedProduct.price * item.quantity;
      reservedProducts.push(reservedProduct);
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
      stockReserved: true,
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
    createdOrder = order;

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      workspace: workspaceId,
      amount: totalAmount,
      paymentMethod: paymentMethod === "COD" ? "COD" : req.body.gateway === "STRIPE" ? "STRIPE" : "RAZORPAY",
      paymentStatus: "pending",
    });
    createdPayment = payment;

    // Remove only this workspace's products from cart
    const orderedProductIds = selectedItems.map((item) =>
      item.product.toString(),
    );

    cart.items = cart.items.filter(
      (item) => !orderedProductIds.includes(item.product.toString()),
    );

    await cart.save();

    await Promise.all([refreshProductSearch(reservedProducts), notifyOrderCreated(order, req.user._id, workspace, req.body?.whatsappOptIn)]);
    addOrderJob({ orderId: order._id.toString() }).catch((error) => console.error("Order job enqueue failed:", error.message));

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: {
        order,
        payment,
      },
    });
  } catch (error) {
    if (createdPayment) await Payment.deleteOne({ _id: createdPayment._id }).catch(() => {});
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id }).catch(() => {});
    if (reservedStock.length) await restoreReservedStock(reservedStock);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Direct single-product checkout used by the store's Buy Now flow.
const createBuyNowOrder = async (req, res) => {
  const requestId = typeof req.body?.requestId === "string" ? req.body.requestId.trim() : "";
  let reservedProduct = null;
  let createdOrder = null;
  let createdPayment = null;
  try {
    const { productId, quantity, color, size, shippingAddress, paymentMethod } = req.body;
    if (requestId.length < 8 || requestId.length > 120) return res.status(400).json({ success: false, message: "Invalid checkout request. Return to the product and try again." });
    const previousOrder = await Order.findOne({ user: req.user._id, checkoutRequestId: requestId });
    if (previousOrder) {
      const previousPayment = await Payment.findOne({ order: previousOrder._id });
      return res.status(200).json({ success: true, message: "Order already created", data: { order: previousOrder, payment: previousPayment } });
    }
    if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      return res.status(400).json({ success: false, message: "Select a valid product quantity." });
    }
    const isStripe = paymentMethod === "ONLINE" && req.body.gateway === "STRIPE";
    if (paymentMethod !== "COD" && !isStripe) return res.status(400).json({ success: false, message: "Choose Cash on Delivery or pay online with Stripe." });
    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.phone || !shippingAddress.addressLine || !shippingAddress.city || !shippingAddress.state || !shippingAddress.pincode) {
      return res.status(400).json({ success: false, message: "Complete shipping address is required." });
    }
    const product = await Product.findOne({ _id: productId, isActive: { $ne: false } });
    if (!product) return res.status(404).json({ success: false, message: "Product is no longer available." });
    if (!Number.isInteger(product.stock) || quantity > product.stock) return res.status(400).json({ success: false, message: "Requested quantity exceeds available stock." });
    if (Array.isArray(product.color) && product.color.length && !product.color.includes(color)) return res.status(400).json({ success: false, message: "Choose an available product colour." });
    if (Array.isArray(product.size) && product.size.length && !product.size.includes(size)) return res.status(400).json({ success: false, message: "Choose an available product size." });
    const workspace = await Workspace.findOne({ _id: product.workspace, status: "active" });
    if (!workspace) return res.status(404).json({ success: false, message: "Store is not available." });

    reservedProduct = await Product.findOneAndUpdate(
      { _id: product._id, isActive: { $ne: false }, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true },
    );
    if (!reservedProduct) return res.status(409).json({ success: false, message: "Requested quantity is no longer available." });

    const subtotal = reservedProduct.price * quantity;
    const order = await Order.create({
      orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      checkoutRequestId: requestId,
      stockReserved: true,
      user: req.user._id,
      workspace: workspace._id,
      items: [{ product: reservedProduct._id, productName: reservedProduct.name, productImage: reservedProduct.image || "", price: reservedProduct.price, quantity, subtotal, color: color || "", size: size || "" }],
      shippingAddress,
      subtotal,
      shippingFee: 0,
      discount: 0,
      totalAmount: subtotal,
      paymentMethod: isStripe ? "ONLINE" : "COD",
      paymentStatus: "pending",
      orderStatus: "pending",
    });
    createdOrder = order;
    const payment = await Payment.create({ order: order._id, user: req.user._id, workspace: workspace._id, amount: subtotal, paymentMethod: isStripe ? "STRIPE" : "COD", paymentStatus: "pending" });
    createdPayment = payment;
    await Promise.all([refreshProductSearch([reservedProduct]), notifyOrderCreated(order, req.user._id, workspace, req.body?.whatsappOptIn)]);
    addOrderJob({ orderId: order._id.toString() }).catch((error) => console.error("Order job enqueue failed:", error.message));
    return res.status(201).json({ success: true, message: "Order created successfully", data: { order, payment } });
  } catch (error) {
    if (createdPayment) await Payment.deleteOne({ _id: createdPayment._id }).catch(() => {});
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id }).catch(() => {});
    if (reservedProduct) await restoreReservedStock([{ productId: reservedProduct._id, quantity: Number(req.body?.quantity) || 0 }]);
    if (error.code === 11000) {
      const previousOrder = await Order.findOne({ user: req.user._id, checkoutRequestId: requestId });
      if (previousOrder) {
        const previousPayment = await Payment.findOne({ order: previousOrder._id });
        return res.status(200).json({ success: true, message: "Order already created", data: { order: previousOrder, payment: previousPayment } });
      }
    }
    return res.status(500).json({ success: false, message: error.message });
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

    const previousStatus = order.orderStatus;
    const updates = { orderStatus: status };
    if (trackingNumber !== undefined && status === "shipped") updates.trackingNumber = trackingNumber;
    if (status === "delivered") updates.deliveredAt = new Date();
    if (status === "cancelled") updates.cancelledAt = new Date();
    if (status === "cancelled" && order.stockReserved) updates.stockReserved = false;

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: previousStatus },
      { $set: updates },
      { new: true },
    );
    if (!updatedOrder) return res.status(409).json({ success: false, message: "This order changed. Refresh and try again." });
    if (status === "cancelled" && order.stockReserved) await returnOrderStock(order);
    if (["confirmed", "processing", "shipped"].includes(status)) await createDeliveryForOrder(updatedOrder);

    res.status(200).json({
      success: true,
      message: "Order status updated",
      data: updatedOrder,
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

    const updates = { orderStatus: "cancelled", cancelledAt: new Date() };
    if (order.stockReserved) updates.stockReserved = false;
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: { $in: ["pending", "confirmed"] }, paymentStatus: { $ne: "paid" } },
      { $set: updates },
      { new: true },
    );
    if (!updatedOrder) return res.status(409).json({ success: false, message: "This order changed. Refresh and try again." });
    if (order.stockReserved) await returnOrderStock(order);

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: updatedOrder,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  returnOrderStock,
  createOrder,
  createBuyNowOrder,
  getMyOrders,
  getOrderById,
  getWorkspaceOrders,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
};
