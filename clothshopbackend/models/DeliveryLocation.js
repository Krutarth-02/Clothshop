const mongoose = require("mongoose");

const deliveryLocationSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Delivery",
      required: true,
    },

    deliveryBoyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryBoy",
      required: true,
    },

    // GeoJSON coordinates
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },

      coordinates: {
        type: [Number],
        required: true,
      },
    },

    accuracy: {
      type: Number,
      default: null,
    },

    speed: {
      type: Number,
      default: null,
    },

    heading: {
      type: Number,
      default: null,
    },

    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Geo queries
deliveryLocationSchema.index({
  location: "2dsphere",
});

// Delivery tracking history
deliveryLocationSchema.index({
  deliveryId: 1,
  recordedAt: -1,
});

// Rider tracking history
deliveryLocationSchema.index({
  workspaceId: 1,
  deliveryBoyId: 1,
  recordedAt: -1,
});

// Optional location history retention: 30 days
deliveryLocationSchema.index(
  {
    recordedAt: 1,
  },
  {
    expireAfterSeconds: 30 * 24 * 60 * 60,
  },
);

const DeliveryLocation = mongoose.model(
  "DeliveryLocation",
  deliveryLocationSchema,
);

module.exports = DeliveryLocation;
