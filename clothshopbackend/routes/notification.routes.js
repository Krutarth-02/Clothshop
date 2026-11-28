const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const {
  deleteNotification,
  getMyNotifications,
  markAllAsRead,
  markAsRead,
} = require("../controllers/notification.controller");
router.use(authMiddleware);

router.get("/", getMyNotifications);

router.patch("/read-all", markAllAsRead);

router.patch("/:id/read", markAsRead);

router.delete("/:id", deleteNotification);

module.exports = router;
