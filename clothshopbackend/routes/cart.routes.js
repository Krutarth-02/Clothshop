const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const {
  addToCart,
  clearCart,
  getCart,
  removeFromCart,
  updateCartQuantity,
} = require("../controllers/cart.controller");

// All cart routes require authentication
router.use(authMiddleware);

router.get("/", getCart);

router.post("/add", addToCart);

router.patch("/update/:productId", updateCartQuantity);

router.delete("/remove/:productId", removeFromCart);

router.delete("/clear", clearCart);

module.exports = router;
