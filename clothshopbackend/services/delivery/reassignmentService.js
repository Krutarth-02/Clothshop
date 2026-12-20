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

const reassignDelivery = async ({
  workspaceId,
  deliveryId,
  newRiderId,
  adminId,
}) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const delivery = await Delivery.findOne({
        _id: deliveryId,
        workspaceId,
        deliveryMode: "own",
        status: {
          $in: ACTIVE_STATUSES,
        },
      }).session(session);

      if (!delivery) {
        throw new Error("DELIVERY_NOT_FOUND");
      }

      const oldRiderId = delivery.assignedTo;

      if (String(oldRiderId) === String(newRiderId)) {
        throw new Error("SAME_RIDER");
      }

      // Release old rider.
      if (oldRiderId) {
        const oldActiveCount = await Delivery.countDocuments({
          workspaceId,
          assignedTo: oldRiderId,
          _id: { $ne: delivery._id },
          status: { $in: ACTIVE_STATUSES },
        }).session(session);

        if (oldActiveCount === 0) {
          await DeliveryBoy.updateOne(
            {
              _id: oldRiderId,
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

      // Reserve new rider.
      const newRider = await DeliveryBoy.findOneAndUpdate(
        {
          _id: newRiderId,
          workspaceId,
          status: "active",
          availability: "online",
        },
        {
          $set: {
            availability: "busy",
          },
          $inc: {
            totalAssignedDeliveries: 1,
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!newRider) {
        throw new Error("NEW_RIDER_NOT_AVAILABLE");
      }

      const otherActive = await Delivery.countDocuments({
        workspaceId,
        assignedTo: newRider._id,
        status: { $in: ACTIVE_STATUSES },
      }).session(session);

      if (otherActive > 0) {
        throw new Error("NEW_RIDER_ALREADY_BUSY");
      }

      delivery.assignedTo = newRider._id;
      delivery.assignedAt = new Date();

      delivery.statusHistory.push({
        status: delivery.status,
        updatedBy: adminId,
        note: "Delivery reassigned to another rider",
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
  reassignDelivery,
};
