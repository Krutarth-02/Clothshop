const mongoose = require("mongoose");
const ProductSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    image: {
      type: String,
    },
    // All photos of the product; the first one is also kept in `image` (the cover).
    images: { type: [{ type: String, trim: true }], default: [] },
    // Actual photos of this product in each available colour.
    colorImages: {
      type: [
        new mongoose.Schema(
          {
            color: { type: String, required: true, trim: true },
            images: { type: [{ type: String, trim: true }], default: [] },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
    color: {
      type: [String],
    },
    size: {
      type: [String],
    },
    sizeChart: {
      type: [
        new mongoose.Schema(
          {
            size: { type: String, required: true, trim: true },
            chestCm: { type: Number, required: true, min: 1 },
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
    category: {
      type: String,
    },
    stock: {
      type: Number,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    // AI-generated draft, kept separate for admin approval.
    aiGeneratedDescription: {
      type: String,
      default: "",
    },
    embedding: {
      type: [Number],
      default: undefined,
      select: false,
    },
  },
  { timestamps: true },
);

const Product = mongoose.model("Product", ProductSchema);
module.exports = Product;
