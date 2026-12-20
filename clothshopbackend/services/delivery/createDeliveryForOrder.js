const Delivery = require("../../models/Delivery");
const { generateDeliveryNumber } = require("../../utils/deliveryHelpers");

// Creates the delivery record for an order the first time it is confirmed. Safe to call repeatedly.
const createDeliveryForOrder = async (order) => {
  try {
    if (!order || ["cancelled"].includes(order.orderStatus)) return null;
    const existing = await Delivery.findOne({ orderId: order._id }).select("_id");
    if (existing) return existing;
    const ship = order.shippingAddress || {};
    const destination = {
      name: ship.fullName, phone: ship.phone, addressLine1: ship.addressLine || "Not provided",
      city: ship.city || "Not provided", state: ship.state, country: ship.country || "India", pincode: ship.pincode || "000000",
    };
    return await Delivery.create({
      workspaceId: order.workspace, orderId: order._id, customerId: order.user,
      deliveryNumber: generateDeliveryNumber(), deliveryMode: "own", status: "pending",
      // Workspaces don't store a pickup address yet, so the store pickup point reuses the delivery city.
      pickupAddress: { name: "Store pickup", addressLine1: "Store pickup point", city: destination.city, state: destination.state, country: destination.country, pincode: destination.pincode },
      deliveryAddress: destination,
      statusHistory: [{ status: "pending", note: "Delivery created", updatedAt: new Date() }],
    });
  } catch (error) {
    console.error("Delivery creation failed:", error.message);
    return null;
  }
};

module.exports = createDeliveryForOrder;
