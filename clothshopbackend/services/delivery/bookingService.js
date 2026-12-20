const mongoose = require("mongoose");

const Delivery = require("../../models/Delivery");

const { getProviderInstance } = require("./providerService");

const bookThirdPartyDelivery = async ({
  workspaceId,
  deliveryId,
  provider,
}) => {
  const delivery = await Delivery.findOne({
    _id: deliveryId,
    workspaceId,
    deliveryMode: "third_party",
    status: {
      $in: ["pending", "searching"],
    },
  });

  if (!delivery) {
    throw new Error("DELIVERY_NOT_AVAILABLE");
  }

  if (delivery.providerId) {
    throw new Error("DELIVERY_ALREADY_BOOKED");
  }

  const { instance, config } = await getProviderInstance({
    provider,
    workspaceId,
  });

  const booking = await instance.createShipment({
    deliveryNumber: delivery.deliveryNumber,
    pickupAddress: delivery.pickupAddress,
    deliveryAddress: delivery.deliveryAddress,
    orderId: delivery.orderId,
  });

  if (!booking?.externalOrderId) {
    throw new Error("INVALID_PROVIDER_BOOKING_RESPONSE");
  }

  // Conditional update protects against duplicate bookings.
  const updated = await Delivery.findOneAndUpdate(
    {
      _id: delivery._id,
      workspaceId,
      providerId: null,
      status: {
        $in: ["pending", "searching"],
      },
    },
    {
      $set: {
        providerId: config._id,
        externalOrderId: booking.externalOrderId,
        trackingNumber: booking.trackingNumber || null,
        trackingUrl: booking.trackingUrl || null,
        status: "booked",
      },
      $push: {
        statusHistory: {
          status: "booked",
          note: `Booked through ${provider}`,
          updatedAt: new Date(),
        },
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updated) {
    // Provider booking may already exist externally.
    // Do not blindly create another shipment.
    throw new Error("BOOKING_PERSISTENCE_CONFLICT");
  }

  return updated;
};

module.exports = {
  bookThirdPartyDelivery,
};
