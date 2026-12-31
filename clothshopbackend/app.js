const express = require("express");
const path = require("node:path");
const { createServer } = require("node:http");
const app = express();
const connectDB = require("./config/db");
const { connectRedis } = require("./config/redis");
const { initializeSocket } = require("./config/socket");
const getFrontendOrigin = require("./config/frontendOrigin");
const startNotificationCron = require("./cron/notificationCron");
const seedSuperAdmin = require("./services/seedSuperAdmin");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const errorHandler = require("./middlewares/error.middleware");
const { startWorkers, closeWorkers } = require("./workers");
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
// Stripe webhooks need the raw body for signature verification, so mount before express.json().
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  require("./controllers/stripe.controller").webhook,
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));

// Routes
const authRoute = require("./routes/auth.routes");
const productRoute = require("./routes/product.routes");
const userRoute = require("./routes/user.routes");
const notificationRoute = require("./routes/notification.routes");
const whatsappRoute = require("./routes/whatsapp.routes");
const supportTicketRoute = require("./routes/supportTicket.routes");
const assistantSettingsRoute = require("./routes/assistantSettings.routes");
const paymentRoute = require("./routes/payment.routes");
const contactRoute = require("./routes/contact.routes");
const cartRoutes = require("./routes/cart.routes");
const wishlistRoutes = require("./routes/wishlist.routes");
const superAdminRoutes = require("./routes/superadmin.routes");
const orderRoutes = require("./routes/order.routes");
const paymentRoutes = require("./routes/payment.routes");
const reviewRoutes = require("./routes/review.routes");
const searchRoutes = require("./routes/search.routes");
const workspaceRoutes = require("./routes/workspace.routes");
const teamRoutes = require("./routes/team.routes");
const categoryRoutes = require("./routes/category.routes");
const aiRoutes = require("./routes/ai.routes");
const deliveryBoyRoutes = require("./routes/deliveryBoy.routes");
const deliveryRoutes = require("./routes/delivery.routes");

app.use("/api/auth", authRoute);
app.use("/api/products", productRoute);
app.use("/api/user", userRoute);
app.use("/api/notifications", notificationRoute);
app.use("/api/whatsapp", whatsappRoute);
app.use("/api/support", supportTicketRoute);
app.use("/api/assistant", assistantSettingsRoute);
app.use("/api/payments", paymentRoute);
app.use("/api/contact", contactRoute);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/superadmin", superAdminRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/delivery-boys", deliveryBoyRoutes);
app.use("/api/deliveries", deliveryRoutes);

app.use(errorHandler);

const port = process.env.PORT || 3000;
async function startServer() {
  await connectDB();
  try {
    await connectRedis();
  } catch (error) {
    console.error(
      "Redis unavailable; continuing without cache:",
      error.message,
    );
  }
  await seedSuperAdmin();
  const httpServer = createServer(app);
  initializeSocket(httpServer);
  startWorkers();
  await startNotificationCron();
  httpServer.listen(port, () =>
    console.log("Server is running on port " + port),
  );
}
const shutdown = async () => {
  console.log("Shutting down server...");

  await closeWorkers();

  process.exit(0);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
startServer();
module.exports = app;
