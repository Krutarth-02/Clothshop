const deliveryQueue = require("../../queues/delivery.queue");

const addDeliveryJob = async ({ name, data, jobId, delay = 0 }) => {
  return deliveryQueue.add(name, data, {
    jobId,
    delay,
  });
};

const scheduleDeliveryNotification = async (delivery) => {
  return addDeliveryJob({
    name: "delivery-notification",
    jobId: `delivery-notification-${delivery._id}`,
    data: {
      deliveryId: delivery._id.toString(),
      workspaceId: delivery.workspaceId.toString(),
      orderId: delivery.orderId.toString(),
      event: "DELIVERY_ASSIGNED",
    },
  });
};

const scheduleProviderBooking = async (deliveryId) => {
  return addDeliveryJob({
    name: "provider-booking",
    jobId: `provider-booking-${deliveryId}`,
    data: {
      deliveryId: deliveryId.toString(),
    },
  });
};

const scheduleStatusSync = async (deliveryId) => {
  return addDeliveryJob({
    name: "provider-status-sync",
    jobId: `provider-status-sync-${deliveryId}-${Date.now()}`,
    data: {
      deliveryId: deliveryId.toString(),
    },
  });
};

module.exports = {
  addDeliveryJob,
  scheduleDeliveryNotification,
  scheduleProviderBooking,
  scheduleStatusSync,
};
