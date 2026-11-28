const express = require("express");
const { createServer } = require("node:http");
const app = express();
const connectDB = require("./config/db");
const { initializeSocket } = require("./config/socket");
const getFrontendOrigin = require("./config/frontendOrigin");
const { startNotificationCron } = require("./cron/notificationCron");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const errorHandler = require("./middlewares/error.middleware");
app.use(cookieParser());
require("dotenv").config();

// Connect to the database

// Middleware
app.use(
  cors({
    origin: getFrontendOrigin(),
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const authRoute = require("./routes/auth.routes");
const productRoute = require("./routes/product.routes");
const userRoute = require("./routes/user.routes");
const notificationRoute = require("./routes/notification.routes");
const paymentRoute = require("./routes/payment.routes");
const contactRoute = require("./routes/contact.routes");

app.use("/api/auth", authRoute);
app.use("/api/products", productRoute);
app.use("/api/user", userRoute);
app.use("/api/notifications", notificationRoute);
app.use("/api/payments", paymentRoute);
app.use("/api/contact", contactRoute);
app.use(errorHandler);

const port = process.env.PORT || 3000;
async function startServer() {
  await connectDB();
  const httpServer = createServer(app);
  initializeSocket(httpServer);
  await startNotificationCron();
  httpServer.listen(port, () =>
    console.log("Server is running on port " + port),
  );
}
startServer();
module.exports = app;
