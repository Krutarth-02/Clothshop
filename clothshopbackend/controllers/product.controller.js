const Product = require("../models/Product");
const Payment = require("../models/Payment");
const mongoose = require("mongoose");
const { createHash } = require("node:crypto");
const {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} = require("../utils/errors");
const { notifyOrderConfirmed } = require("../cron/notificationCron");
const getFrontendOrigin = require("../config/frontendOrigin");
const {
  indexProduct,
  removeProduct,
} = require("../services/elasticsearchService");

const { clearProductSearchCache } = require("../services/redisService");

const productOptions = (value) => {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = [value];
    }
  }
  if (!Array.isArray(value)) return [];
  return value
    .filter((option) => typeof option === "string" && option.trim())
    .map((option) => option.trim());
};

const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find();
    res
      .status(200)
      .json({ message: "Products retrieved successfully", data: products });
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { _id } = req.params;
    const product = await Product.findById(_id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res
      .status(200)
      .json({ message: "Product retrieved successfully", data: product });
  } catch (error) {
    next(error);
  }
};

const searchProducts = async (req, res, next) => {
  try {
    const keyword =
      typeof req.query.keyword === "string" ? req.query.keyword.trim() : "";
    if (!keyword || keyword.length > 120) {
      return res.status(400).json({
        message: "Enter a product name between 1 and 120 characters.",
      });
    }
    const page = Number(req.query.page || 1);
    const limit = 5;
    if (!Number.isSafeInteger(page) || page < 1 || page > 100000) {
      return res.status(400).json({ message: "Invalid search page." });
    }
    const words = keyword
      .split(/\s+/)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const filter = {
      $and: words.map((word) => ({ name: { $regex: word, $options: "i" } })),
    };
    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ name: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);
    return res.status(200).json({
      success: true,
      count: products.length,
      total,
      page,
      limit,
      hasMore: page * limit < total,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

const placeBuyNowOrder = async (req, res, next) => {
  try {
    const origin = req.get("origin");
    if (origin && origin !== getFrontendOrigin())
      throw new ForbiddenError("Place orders from the storefront.");
    if (!req.is("application/json"))
      throw new BadRequestError("Send checkout details as JSON.");

    const productId = req.params._id;
    const {
      quantity,
      color = "",
      size = "",
      shippingAddress,
      delivery,
      paymentMethod,
      requestId,
      expectedUnitPricePaise,
    } = req.body || {};
    if (
      !mongoose.isObjectIdOrHexString(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      throw new BadRequestError("Choose a valid product and quantity.");
    }
    if (
      typeof color !== "string" ||
      color.length > 100 ||
      typeof size !== "string" ||
      size.length > 100
    ) {
      throw new BadRequestError("Choose valid product options.");
    }
    if (paymentMethod !== "cod")
      throw new BadRequestError("Choose Cash on Delivery.");
    if (
      typeof requestId !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        requestId,
      ) ||
      !Number.isSafeInteger(expectedUnitPricePaise) ||
      expectedUnitPricePaise < 0
    ) {
      throw new BadRequestError(
        "Open Buy Now again to start a valid checkout.",
      );
    }

    const address = { country: "India" };
    for (const [field, maxLength] of Object.entries({
      fullName: 100,
      phone: 10,
      addressLine: 300,
      city: 100,
      state: 100,
      postalCode: 6,
    })) {
      const value = shippingAddress?.[field];
      if (
        typeof value !== "string" ||
        !value.trim() ||
        value.trim().length > maxLength
      ) {
        throw new BadRequestError("Complete all delivery address fields.");
      }
      address[field] = value.trim();
    }
    if (
      !/^[6-9]\d{9}$/.test(address.phone) ||
      !/^[1-9]\d{5}$/.test(address.postalCode)
    ) {
      throw new BadRequestError(
        "Enter a valid Indian mobile number and PIN code.",
      );
    }
    if (
      typeof delivery?.startAt !== "string" ||
      typeof delivery?.endAt !== "string"
    ) {
      throw new BadRequestError("Choose a valid preferred delivery slot.");
    }
    const startAt = new Date(delivery.startAt);
    const endAt = new Date(delivery.endAt);
    if (
      !Number.isFinite(startAt.getTime()) ||
      !Number.isFinite(endAt.getTime()) ||
      startAt.toISOString() !== delivery?.startAt ||
      endAt.toISOString() !== delivery?.endAt ||
      endAt <= startAt
    ) {
      throw new BadRequestError("Choose a valid preferred delivery slot.");
    }

    const selectedColor = color.trim();
    const selectedSize = size.trim();
    const lookup = { userId: req.user.userId, requestId };
    const requestFingerprint = createHash("sha256")
      .update(
        JSON.stringify({
          productId,
          quantity,
          selectedColor,
          selectedSize,
          address,
          startAt,
          endAt,
          expectedUnitPricePaise,
        }),
      )
      .digest("hex");

    let order;
    let created = false;
    try {
      const result = await mongoose.connection.transaction(async (session) => {
        const existing = await Payment.findOne(lookup).session(session).lean();
        if (existing) return { order: existing, created: false };

        if (startAt <= new Date())
          throw new BadRequestError("Choose a future preferred delivery slot.");
        const product = await Product.findById(productId)
          .session(session)
          .lean();
        if (!product)
          throw new NotFoundError("This product is no longer available.");
        const colors = productOptions(product.color);
        const sizes = productOptions(product.size);
        if (
          (colors.length ? !colors.includes(selectedColor) : selectedColor) ||
          (sizes.length ? !sizes.includes(selectedSize) : selectedSize)
        ) {
          throw new ConflictError(
            "The selected product options have changed. Choose again.",
          );
        }

        const pricePaise = Math.round(product.price * 100);
        if (
          !Number.isSafeInteger(pricePaise * quantity) ||
          pricePaise !== expectedUnitPricePaise
        ) {
          throw new ConflictError(
            "The product price has changed. Review it before placing your order.",
          );
        }
        if (!Number.isInteger(product.stock) || product.stock < quantity) {
          throw new ConflictError(
            "The selected quantity is no longer available.",
          );
        }
        const stock = await Product.updateOne(
          { _id: productId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { session },
        );
        if (!stock.modifiedCount)
          throw new ConflictError(
            "The selected quantity is no longer available.",
          );

        const totalAmount = (pricePaise * quantity) / 100;
        const [payment] = await Payment.create(
          [
            {
              ...lookup,
              requestFingerprint,
              productId: [productId],
              items: [
                {
                  productId,
                  name: product.name,
                  image: product.image,
                  color: selectedColor,
                  size: selectedSize,
                  quantity,
                  unitPrice: pricePaise / 100,
                  lineTotal: totalAmount,
                },
              ],
              shippingAddress: address,
              delivery: { startAt, endAt },
              paymentMethod: "cod",
              orderStatus: "confirmed",
              subtotal: totalAmount,
              totalAmount,
            },
          ],
          { session },
        );
        return { order: payment.toObject(), created: true };
      });
      ({ order, created } = result);
    } catch (err) {
      if (err.code !== 11000) throw err;
      order = await Payment.findOne(lookup).lean();
      if (!order) throw err;
    }

    if (order.requestFingerprint !== requestFingerprint) {
      throw new ConflictError(
        "This checkout already placed an order with different details.",
      );
    }
    res.status(created ? 201 : 200).json({
      data: {
        orderId: order._id,
        items: order.items,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        delivery: {
          startAt: order.delivery.startAt,
          endAt: order.delivery.endAt,
        },
      },
    });
    if (!order.delivery.confirmationNotifiedAt) {
      void notifyOrderConfirmed(order).catch((err) => {
        console.error(
          "Order notification will be retried by cron:",
          String(order._id),
          err.name,
        );
      });
    }
  } catch (error) {
    next(error);
  }
};


module.exports = {
  getProducts,
  getProductById,
  searchProducts,
  placeBuyNowOrder,
};
