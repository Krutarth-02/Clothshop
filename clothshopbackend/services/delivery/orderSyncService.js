const Order = require("../../models/Order");

const syncOrderDeliveryStatus = async ({
  orderId,
  workspaceId,
  deliveryStatus,
  session,
}) => {
  const order = await Order.findOne({
    _id: orderId,
    workspaceId,
  }).session(session || null);

  if (!order) {
    throw new Error("ORDER_NOT_FOUND");
  }

  // Map only delivery-related states.
  const statusMap = {
    picked_up: "shipped",
    in_transit: "shipped",
    out_for_delivery: "out_for_delivery",
    delivered: "delivered",
    failed: "delivery_failed",
  };

  const mappedStatus = statusMap[deliveryStatus];

  if (!mappedStatus) {
    return order;
  }

  // Do not overwrite cancelled or refunded orders.
  if (["cancelled", "refunded"].includes(order.status)) {
    return order;
  }

  order.deliveryStatus = deliveryStatus;

  // Only update status if your existing order workflow
  // supports these values.
  if (order.schema.path("status")) {
    const allowed = order.schema.path("status").enumValues;

    if (allowed.includes(mappedStatus)) {
      order.status = mappedStatus;
    }
  }

  await order.save({ session });

  return order;
};

module.exports = {
  syncOrderDeliveryStatus,
};
