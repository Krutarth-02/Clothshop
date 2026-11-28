const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const { apiLimiter } = require("../middlewares/rateLimiter.middleware");
const { getNotifications, createNotification, respondToDelivery } = require("../controllers/notification.controller");
const getFrontendOrigin = require("../config/frontendOrigin");

const checkOrigin = (req, res, next) => {
  const origin = req.get("origin");
  if (origin && origin !== getFrontendOrigin()) {
    return res.status(403).json({ message: "Send notification requests from the storefront." });
  }
  next();
};

router.get("/", authMiddleware, getNotifications);
router.patch("/:notificationId/delivery", checkOrigin, authMiddleware, respondToDelivery);

if (process.env.NODE_ENV === "development") {
  router.post("/", checkOrigin, authMiddleware, apiLimiter, createNotification);
}

module.exports = router;
