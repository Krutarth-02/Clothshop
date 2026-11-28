const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
// GET MY CART
const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      user: req.user._id,
    }).populate({
      path: "items.product",
      select: "name price image images stock isActive workspace category",
    });

    if (!cart) {
      return res.status(200).json({
        success: true,
        cart: {
          items: [],
          totalItems: 0,
          totalAmount: 0,
        },
      });
    }

    // Remove unavailable products from display
    const validItems = cart.items.filter(
      (item) => item.product && item.product.isActive && item.product.stock > 0,
    );

    const items = validItems.map((item) => ({
      product: item.product,
      quantity: item.quantity,
      subtotal: item.product.price * item.quantity,
    }));

    const totalItems = items.reduce((total, item) => total + item.quantity, 0);

    const totalAmount = items.reduce((total, item) => total + item.subtotal, 0);

    res.status(200).json({
      success: true,
      cart: {
        items,
        totalItems,
        totalAmount,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ADD TO CART
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: "Invalid quantity",
      });
    }

    // Verify product
    const product = await Product.findOne({
      _id: productId,
      isActive: { $ne: false },
      stock: { $gt: 0 },
    });

    if (!product) {
      return res.status(404).json({
        message: "Product unavailable",
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        message: "Requested quantity exceeds available stock",
      });
    }

    let cart = await Cart.findOne({
      user: req.user._id,
    });

    if (!cart) {
      cart = new Cart({
        user: req.user._id,
        items: [],
      });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId,
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;

      if (newQuantity > product.stock) {
        return res.status(400).json({
          message: "Maximum stock limit reached",
        });
      }

      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        product: productId,
        quantity,
      });
    }

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Product added to cart",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE CART QUANTITY
const updateCartQuantity = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (
      !mongoose.isValidObjectId(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({
        message: "Invalid product ID or quantity",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: { $ne: false },
      stock: { $gte: quantity },
    });

    if (!product) {
      return res.status(400).json({
        message: "Product unavailable or insufficient stock",
      });
    }

    const cart = await Cart.findOneAndUpdate(
      {
        user: req.user._id,
        "items.product": productId,
      },
      {
        $set: {
          "items.$.quantity": quantity,
        },
      },
      { new: true },
    );

    if (!cart) {
      return res.status(404).json({
        message: "Product not found in cart",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cart quantity updated",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// REMOVE PRODUCT FROM CART
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;

    const cart = await Cart.findOneAndUpdate(
      {
        user: req.user._id,
      },
      {
        $pull: {
          items: {
            product: productId,
          },
        },
      },
      { new: true },
    );

    if (!cart) {
      return res.status(404).json({
        message: "Cart not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product removed from cart",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// CLEAR CART
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      {
        user: req.user._id,
      },
      {
        $set: {
          items: [],
        },
      },
      { new: true },
    );

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
};
