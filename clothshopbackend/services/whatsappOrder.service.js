const User = require("../models/User");
const { addWhatsAppOrderJob } = require("../queues/notificationQueue");

// Queues the WhatsApp "order received" message for customers who opted in. It must never block or fail an order,
// so everything here is best-effort with a short timeout (Redis down, WhatsApp down, bad number...).
// `optIn` is the checkout checkbox: true/false saves the customer's choice, undefined keeps what they chose before.
const queueWhatsAppOrderMessage = async (order, buyerId, optIn) => {
  try {
    if (typeof optIn === "boolean") await User.updateOne({ _id: buyerId }, { $set: { whatsappOptIn: optIn } });
    const buyer = await User.findById(buyerId).select("fullName whatsappOptIn");
    if (!buyer?.whatsappOptIn) return false;
    const phone = order.shippingAddress?.phone;
    if (!phone) return false;
    await Promise.race([
      addWhatsAppOrderJob({ orderId: String(order._id), orderNumber: order.orderNumber, workspaceId: order.workspace ? String(order.workspace) : undefined, phone, name: order.shippingAddress?.fullName || buyer.fullName }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("queue timed out")), 3000)),
    ]);
    return true;
  } catch (error) {
    console.error("WhatsApp order message could not be queued:", error.message);
    return false;
  }
};

module.exports = { queueWhatsAppOrderMessage };
