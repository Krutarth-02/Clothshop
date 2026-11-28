const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware");
const Payment = require("../models/Payment");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
  const data = await Payment.find({ userId: req.user.userId })
    .select("productId createdAt status paymentMethod totalAmount")
    .populate("productId", "name image category")
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  res.json({ data });
});

module.exports = router;
