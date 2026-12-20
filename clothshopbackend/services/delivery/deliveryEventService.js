const publishDeliveryEvent = async ({
  io,
  workspaceId,
  userId,
  deliveryId,
  event,
  data = {},
}) => {
  const payload = {
    event,
    deliveryId: String(deliveryId),
    data,
    timestamp: new Date(),
  };

  // Workspace admin notification
  io.to(`workspace:${workspaceId}`).emit("delivery:update", payload);

  // Specific user notification
  if (userId) {
    io.to(`user:${userId}`).emit("delivery:notification", payload);
  }
};

module.exports = {
  publishDeliveryEvent,
};
