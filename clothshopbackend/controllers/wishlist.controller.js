const mongoose = require("mongoose");
const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
// GET MY WISHLIST
const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({
      userId: req.user._id,
    }).populate({
      path: "products",
      select: "name price image images stock isActive workspace category",
    });

    const products = (wishlist?.products || []).filter(
      (product) => product && product.isActive,
    );

    res.status(200).json({
      success: true,
      wishlist: {
        products,
        totalItems: products.length,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ADD TO WISHLIST
const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: { $ne: false },
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      {
        userId: req.user._id,
      },
      {
        $addToSet: {
          products: productId,
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      },
    );

    res.status(200).json({
      success: true,
      message: "Product added to wishlist",
      wishlist,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// REMOVE FROM WISHLIST
const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      {
        userId: req.user._id,
      },
      {
        $pull: {
          products: productId,
        },
      },
      { new: true },
    );

    if (!wishlist) {
      return res.status(404).json({
        message: "Wishlist not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist",
      wishlist,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// CLEAR WISHLIST
const clearWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOneAndUpdate(
      {
        userId: req.user._id,
      },
      {
        $set: {
          products: [],
        },
      },
      { new: true },
    );

    res.status(200).json({
      success: true,
      message: "Wishlist cleared",
      wishlist,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
};
