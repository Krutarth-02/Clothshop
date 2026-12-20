const mongoose = require("mongoose");

const {
  DELIVERY_MODES,
  DELIVERY_STATUSES,
} = require("../constants/delivery.constants");

const addressSchema = new mongoose.Schema(
  {
    name: String,

    phone: String,

    addressLine1: {
      type: String,
      required: true,
    },

    addressLine2: String,

    landmark: String,

    city: {
      type: String,
      required: true,
    },

    state: String,

    country: {
      type: String,
      default: "India",
    },

    pincode: {
      type: String,
      required: true,
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
      },

      coordinates: [Number],
    },
  },
  {
    _id: false,
  },
);

const deliverySchema = new mongoose.Schema(
  {
    // Workspace
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    // Existing Order reference
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    // Customer
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Delivery identification
    deliveryNumber: {
      type: String,
      required: true,
      trim: true,
    },

    // Delivery mode
    deliveryMode: {
      type: String,
      enum: Object.values(DELIVERY_MODES),
      required: true,
    },

    // Own delivery assignment
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryBoy",
      default: null,
    },

    assignedAt: Date,

    // Third-party provider
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryProvider",
      default: null,
    },

    externalOrderId: {
      type: String,
      default: null,
    },

    trackingNumber: {
      type: String,
      default: null,
    },

    trackingUrl: {
      type: String,
      default: null,
    },

    // Pickup and destination
    pickupAddress: {
      type: addressSchema,
      required: true,
    },

    deliveryAddress: {
      type: addressSchema,
      required: true,
    },

    // Delivery status
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: "pending",
      index: true,
    },

    // Estimated and actual delivery
    estimatedPickupAt: Date,

    estimatedDeliveryAt: Date,

    // Live tracking (latest rider position; history lives in DeliveryLocation)
    currentLocation: {
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
      accuracy: Number,
      heading: Number,
      speed: Number,
      updatedAt: Date,
    },
    lastLocationUpdatedAt: Date,
    trackingStartedAt: Date,

    pickedUpAt: Date,

    deliveredAt: Date,

    cancelledAt: Date,

    // Delivery OTP
    deliveryOtp: {
      hash: {
        type: String,
        select: false,
      },

      expiresAt: Date,

      verifiedAt: Date,

      attempts: {
        type: Number,
        default: 0,
      },
    },

    // Proof of delivery
    proofOfDelivery: {
      imageUrl: {
        type: String,
        default: null,
      },

      signatureUrl: {
        type: String,
        default: null,
      },

      receiverName: String,

      deliveredAt: Date,
    },

    // Delivery charges
    charges: {
      deliveryFee: {
        type: Number,
        default: 0,
        min: 0,
      },

      platformFee: {
        type: Number,
        default: 0,
        min: 0,
      },

      providerFee: {
        type: Number,
        default: 0,
        min: 0,
      },

      tax: {
        type: Number,
        default: 0,
        min: 0,
      },

      total: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    // Cash on delivery
    cod: {
      isCOD: {
        type: Boolean,
        default: false,
      },

      amountToCollect: {
        type: Number,
        default: 0,
        min: 0,
      },

      collectedAmount: {
        type: Number,
        default: 0,
        min: 0,
      },

      collectedAt: Date,
    },

    // Delivery failure
    failure: {
      reason: String,

      description: String,

      failedAt: Date,

      failedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },

    // Status history
    statusHistory: [
      {
        status: {
          type: String,
          enum: DELIVERY_STATUSES,
        },

        note: String,

        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },

        updatedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Additional information
    notes: String,

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

// One delivery record per order per workspace
deliverySchema.index(
  {
    workspaceId: 1,
    orderId: 1,
  },
  {
    unique: true,
  },
);

// Unique delivery number within workspace
deliverySchema.index(
  {
    workspaceId: 1,
    deliveryNumber: 1,
  },
  {
    unique: true,
  },
);

// Find deliveries by status
deliverySchema.index({
  workspaceId: 1,
  status: 1,
  createdAt: -1,
});

// Find rider's deliveries
deliverySchema.index({
  workspaceId: 1,
  assignedTo: 1,
  status: 1,
});

// Find provider shipments
deliverySchema.index({
  providerId: 1,
  externalOrderId: 1,
});

const Delivery = mongoose.model("Delivery", deliverySchema);

module.exports = Delivery;
