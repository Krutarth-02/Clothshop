const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { parseCookie } = require("cookie");
const User = require("../models/User.js");
const mongoose = require("mongoose");
const Delivery = require("../models/Delivery");
const { canTrackDelivery, FINISHED_STATUSES, deliveryRoom } = require("../services/delivery/trackingAccess");
let io;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  // Socket authentication
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookie(socket.handshake.headers.cookie || "");

      const token = cookies.token || socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Unauthorized"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.userId).select("_id role status +sessionVersion");

      if (!user || user.status === "suspended" || (decoded.version || 0) !== (user.sessionVersion || 0)) {
        return next(new Error("User not authorized"));
      }

      socket.user = user;

      next();
    } catch (error) {
      next(new Error("Invalid socket authentication"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();

    // Private user room
    socket.join(`user:${userId}`);

    // Role-based room
    socket.join(`role:${socket.user.role}`);

    console.log("User connected:", userId);

    // Live delivery tracking: only people allowed to see a delivery may join its room.
    socket.on("delivery:subscribe", async (payload, callback) => {
      const reply = typeof callback === "function" ? callback : () => {};
      try {
        const deliveryId = payload?.deliveryId;
        if (!mongoose.isValidObjectId(deliveryId)) return reply({ success: false, message: "Invalid delivery." });
        const delivery = await Delivery.findById(deliveryId).select("customerId assignedTo workspaceId status").lean();
        if (!delivery || FINISHED_STATUSES.includes(delivery.status) || !(await canTrackDelivery(socket.user, delivery))) {
          return reply({ success: false, message: "Tracking is not available." });
        }
        await socket.join(deliveryRoom(deliveryId));
        return reply({ success: true });
      } catch {
        return reply({ success: false, message: "Unable to subscribe." });
      }
    });
    socket.on("delivery:unsubscribe", ({ deliveryId } = {}) => {
      if (mongoose.isValidObjectId(deliveryId)) socket.leave(deliveryRoom(deliveryId));
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", userId);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO not initialized");
  }

  return io;
};
module.exports = { initializeSocket, getIO };
