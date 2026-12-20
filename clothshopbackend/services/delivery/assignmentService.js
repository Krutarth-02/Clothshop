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

const assignOwnDelivery = async ({
  workspaceId,
  deliveryId,
  deliveryBoyId,
  adminId,
}) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      // Lock the available rider atomically.
      const rider = await DeliveryBoy.findOneAndUpdate(
        {
          _id: deliveryBoyId,
          workspaceId,
          status: "active",
          availability: "online",
        },
        {
          $set: {
            availability: "busy",
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!rider) {
        throw new Error("RIDER_NOT_AVAILABLE");
      }

      // Check existing active deliveries.
      const activeDelivery = await Delivery.findOne({
        workspaceId,
        assignedTo: rider._id,
        status: { $in: ACTIVE_STATUSES },
      }).session(session);

      if (activeDelivery) {
        throw new Error("RIDER_ALREADY_BUSY");
      }

      // Atomically assign delivery.
      const delivery = await Delivery.findOneAndUpdate(
        {
          _id: deliveryId,
          workspaceId,
          deliveryMode: "own",
          assignedTo: null,
          status: {
            $in: ["pending", "searching"],
          },
        },
        {
          $set: {
            assignedTo: rider._id,
            assignedAt: new Date(),
            status: "assigned",
          },
          $push: {
            statusHistory: {
              status: "assigned",
              updatedBy: adminId,
              note: "Assigned by workspace admin",
              updatedAt: new Date(),
            },
          },
          $inc: {
            __v: 1,
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!delivery) {
        throw new Error("DELIVERY_NOT_AVAILABLE");
      }

      rider.totalAssignedDeliveries += 1;

      await rider.save({ session });

      result = {
        delivery,
        rider,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  assignOwnDelivery,
};
