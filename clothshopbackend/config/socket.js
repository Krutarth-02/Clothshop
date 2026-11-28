const { Server } = require("socket.io");
const cookieParser = require("cookie-parser");
const authMiddleware = require("../middlewares/auth.middleware");
const getFrontendOrigin = require("./frontendOrigin");

let io;

const initializeSocket = (httpServer) => {
  const frontendOrigin = getFrontendOrigin();

  io = new Server(httpServer, {
    cors: {
      origin: frontendOrigin,
      methods: ["GET", "POST"],
      credentials: true,
    },
    allowRequest(req, next) {
      const { origin } = req.headers;
      next(null, !origin || origin === frontendOrigin);
    },
  });

  io.engine.use(cookieParser());
  io.use((socket, next) => {
    const reject = () => next(new Error("Unauthorized"));
    // Convert the HTTP middleware's rejection into a socket connection error.
    const response = { status: () => ({ json: reject }) };

    void authMiddleware(socket.request, response, (error) => {
      if (error) return reject();
      next();
    });
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.request.user.userId}`);
  });

  return io;
};

const publishNotification = (userId) => {
  if (io) io.to(`user:${userId}`).emit("notification:new");
};

module.exports = {
  initializeSocket,
  publishNotification,
};
