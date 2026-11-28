const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
} = require("../controllers/wishlist.controller");

router.use(authMiddleware);

router
  .get("/", getWishlist)
  .post("/add", addToWishlist)
  .delete("/remove/:productId", removeFromWishlist)
  .delete("/clear", clearWishlist);

module.exports = router;
