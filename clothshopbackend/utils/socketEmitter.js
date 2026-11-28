const { getIO } = require("../config/socket");

const emitNotification = (notification) => {
  const io = getIO();

  io.to(`user:${notification.recipient}`).emit("newNotification", notification);
};
module.exports = emitNotification;
