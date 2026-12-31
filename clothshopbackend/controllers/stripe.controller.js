const mongoose = require("mongoose");
const Order = require("../models/Order");
const Workspace = require("../models/Workspace");
const Payment = require("../models/Payment");
const User = require("../models/User");
const getStripe = require("../config/stripe");
const getFrontendOrigin = require("../config/frontendOrigin");
const createNotification = require("../services/notificationService");
const { addOrderJob } = require("../queues/orderQueue");
const { returnOrderStock } = require("./order.controller");
const createDeliveryForOrder = require("../services/delivery/createDeliveryForOrder");

const parseOrderIds = (value) => String(value || "").split(",").filter((id) => mongoose.isValidObjectId(id));

const fail = (res, error) => {
  const status = error.status === 503 ? 503 : error.type?.startsWith("Stripe") ? 502 : 500;
  console.error("Stripe error:", error.message);
  return res.status(status).json({
    success: false,
    message: status === 503 ? "Online payments are not configured yet." : "Payment service error. Please try again.",
  });
};

// Marks the orders on a paid Checkout Session as paid. Safe to call repeatedly (webhook + return page).
const markPaid = async (orderIds, session) => {
  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id || null;
  for (const orderId of orderIds) {
    const payment = await Payment.findOneAndUpdate(
      { order: orderId, paymentStatus: { $ne: "success" } },
      { $set: { paymentStatus: "success", paymentMethod: "STRIPE", transactionId: paymentIntent, gatewayPaymentId: paymentIntent, gatewayOrderId: session.id, paidAt: new Date(), failureReason: "" } },
      { new: true },
    );
    if (!payment) continue; // already processed
    const order = await Order.findOneAndUpdate(
      { _id: orderId, orderStatus: { $ne: "cancelled" } },
      { $set: { paymentStatus: "paid", orderStatus: "confirmed" } },
      { new: true },
    );
    if (!order) {
      console.error(`Stripe payment ${paymentIntent} succeeded for cancelled order ${orderId}; refund needed.`);
      continue;
    }
    await createDeliveryForOrder(order);
    createNotification({
      recipient: order.user, workspace: order.workspace, type: "payment", title: "Payment received",
      message: `Payment for order ${order.orderNumber} was received.`, data: { orderId: String(order._id) }, dedupeKey: `stripe-paid-${order._id}`,
    }).catch((error) => console.error("Payment notification failed:", error.message));
    addOrderJob({ orderId: String(order._id) }).catch((error) => console.error("Order job enqueue failed:", error.message));
  }
};

// Cancels unpaid orders and returns their reserved stock (expired or failed session).
const markFailed = async (orderIds, reason) => {
  for (const orderId of orderIds) {
    const order = await Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: "pending", orderStatus: "pending", paymentMethod: "ONLINE" },
      { $set: { orderStatus: "cancelled", cancelledAt: new Date(), stockReserved: false } },
    );
    if (!order) continue;
    if (order.stockReserved) await returnOrderStock(order);
    await Payment.updateOne({ order: orderId, paymentStatus: { $in: ["pending", "processing"] } }, { $set: { paymentStatus: "failed", failureReason: reason } });
  }
};

// POST /api/payments/stripe/checkout-session  { orderIds: [] }
exports.createCheckoutSession = async (req, res) => {
  try {
    const orderIds = Array.isArray(req.body?.orderIds) ? req.body.orderIds.map(String) : [];
    if (!orderIds.length || orderIds.length > 10 || !orderIds.every((id) => mongoose.isValidObjectId(id))) {
      return res.status(400).json({ success: false, message: "Provide the orders you want to pay for." });
    }
    const orders = await Order.find({ _id: { $in: orderIds }, user: req.user._id, paymentMethod: "ONLINE", paymentStatus: "pending", orderStatus: "pending" });
    if (orders.length !== orderIds.length) {
      return res.status(400).json({ success: false, message: "Some of these orders can no longer be paid online." });
    }
    // Charge in the store's currency (set in Settings → Currency). One checkout can only use one currency.
    const workspaces = await Workspace.find({ _id: { $in: orders.map((order) => order.workspace) } }).select("currency").lean();
    const currencies = [...new Set(workspaces.map((item) => (item.currency || "INR").toUpperCase()))];
    if (currencies.length > 1) {
      return res.status(400).json({ success: false, message: "These orders are from stores that sell in different currencies. Please pay for them one store at a time." });
    }
    const currency = currencies[0] || "INR";
    const zeroDecimal = ["JPY"].includes(currency);
    const stripe = getStripe();
    const origin = getFrontendOrigin();
    const user = await User.findById(req.user._id).select("email");
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: String(req.user._id),
      ...(user?.email ? { customer_email: user.email } : {}),
      line_items: orders.map((order) => ({
        quantity: 1,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: Math.round(order.totalAmount * (zeroDecimal ? 1 : 100)),
          product_data: { name: `Order ${order.orderNumber}`, description: `${order.items.length} item(s)` },
        },
      })),
      metadata: { orderIds: orders.map((order) => String(order._id)).join(","), userId: String(req.user._id) },
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/payment-cancelled?orderIds=${orders.map((order) => order._id).join(",")}`,
    });
    await Payment.updateMany(
      { order: { $in: orders.map((order) => order._id) }, paymentStatus: { $in: ["pending", "processing"] } },
      { $set: { paymentMethod: "STRIPE", gatewayOrderId: session.id, paymentStatus: "processing", currency } },
    );
    return res.status(200).json({ success: true, data: { url: session.url, sessionId: session.id } });
  } catch (error) {
    return fail(res, error);
  }
};

// GET /api/payments/stripe/session/:sessionId  (return page confirms the result even if the webhook is slow)
exports.verifySession = async (req, res) => {
  try {
    const session = await getStripe().checkout.sessions.retrieve(req.params.sessionId);
    if (session.metadata?.userId !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "This payment does not belong to your account." });
    }
    const orderIds = parseOrderIds(session.metadata?.orderIds);
    if (session.payment_status === "paid") await markPaid(orderIds, session);
    const orders = await Order.find({ _id: { $in: orderIds }, user: req.user._id }).select("orderNumber totalAmount paymentStatus orderStatus");
    return res.status(200).json({ success: true, data: { paid: session.payment_status === "paid", orders } });
  } catch (error) {
    return fail(res, error);
  }
};

// POST /api/stripe/webhook  (raw body; signature verified)
exports.webhook = async (req, res) => {
  if (!process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).send("Stripe webhook is not configured.");
  let event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    return res.status(400).send(`Webhook signature error: ${error.message}`);
  }
  try {
    const session = event.data.object;
    const orderIds = parseOrderIds(session.metadata?.orderIds);
    if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) && session.payment_status === "paid") await markPaid(orderIds, session);
    else if (event.type === "checkout.session.expired") await markFailed(orderIds, "Checkout session expired.");
    else if (event.type === "checkout.session.async_payment_failed") await markFailed(orderIds, "Payment failed.");
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Stripe webhook handling failed:", error.message);
    return res.status(500).send("Webhook handler failed.");
  }
};
