const mongoose = require("mongoose");

const Delivery = require("../../models/Delivery");
const DeliveryBoy = require("../../models/DeliveryBoy");

const ACTIVE_STATUSES = [
  "assigned",
  "accepted",
  "pickup_started",
  "picked_up",
  "in_transit",
  "out_for_delivery",
];

const cancelOwnDelivery = async ({
  workspaceId,
  deliveryId,
  adminId,
  reason,
}) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const delivery = await Delivery.findOne({
        _id: deliveryId,
        workspaceId,
        deliveryMode: "own",
        status: { $in: ACTIVE_STATUSES },
      }).session(session);

      if (!delivery) {
        throw new Error("DELIVERY_NOT_FOUND");
      }

      // Release rider only if no other active delivery exists.
      if (delivery.assignedTo) {
        const otherActive = await Delivery.countDocuments({
          workspaceId,
          assignedTo: delivery.assignedTo,
          _id: { $ne: delivery._id },
          status: { $in: ACTIVE_STATUSES },
        }).session(session);

        if (otherActive === 0) {
          await DeliveryBoy.updateOne(
            {
              _id: delivery.assignedTo,
              workspaceId,
            },
            {
              $set: {
                availability: "online",
              },
            },
            { session },
          );
        }
      }

      delivery.status = "cancelled";
      delivery.cancelledAt = new Date();

      delivery.statusHistory.push({
        status: "cancelled",
        updatedBy: adminId,
        note: reason,
        updatedAt: new Date(),
      });

      await delivery.save({ session });

      result = delivery;
    });

    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  cancelOwnDelivery,
};
