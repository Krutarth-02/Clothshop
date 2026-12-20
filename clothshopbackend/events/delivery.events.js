let io;

const initializeDeliveryEvents = (socketInstance) => {
  io = socketInstance;
};

const emitDeliveryUpdate = (workspaceId, payload) => {
  if (!io) return;

  io.to(`workspace:${workspaceId}`).emit("delivery:update", payload);
};

const emitRiderUpdate = (riderId, payload) => {
  if (!io) return;

  io.to(`rider:${riderId}`).emit("delivery:rider-update", payload);
};

module.exports = {
  initializeDeliveryEvents,
  emitDeliveryUpdate,
  emitRiderUpdate,
};
