const mongoose = require("mongoose");

const {
  DELIVERY_BOY_STATUSES,
  DELIVERY_AVAILABILITY,
  VEHICLE_TYPES,
} = require("../constants/delivery.constants");

const deliveryBoySchema = new mongoose.Schema(
  {
    // Workspace reference
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    // Existing User reference
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    employeeId: {
      type: String,
      trim: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    profilePicture: {
      type: String,
      default: null,
    },

    // Vehicle information
    vehicle: {
      type: {
        type: String,
        enum: VEHICLE_TYPES,
        default: "bike",
      },

      number: {
        type: String,
        trim: true,
        uppercase: true,
      },

      model: {
        type: String,
        trim: true,
      },
    },

    // Driving licence
    drivingLicense: {
      number: {
        type: String,
        trim: true,
      },

      documentUrl: {
        type: String,
        default: null,
      },

      expiryDate: {
        type: Date,
      },

      verified: {
        type: Boolean,
        default: false,
      },
    },

    // Availability
    availability: {
      type: String,
      enum: DELIVERY_AVAILABILITY,
      default: "offline",
      index: true,
    },

    status: {
      type: String,
      enum: DELIVERY_BOY_STATUSES,
      default: "active",
    },

    // Current location (GeoJSON)
    currentLocation: {
      type: {
        type: String,
        enum: ["Point"],
        default: undefined,
      },

      coordinates: {
        type: [Number],
        default: undefined,
      },

      updatedAt: Date,
    },

    // Working information
    workingHours: {
      startTime: String,
      endTime: String,
    },

    // Performance
    totalAssignedDeliveries: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalCompletedDeliveries: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalFailedDeliveries: {
      type: Number,
      default: 0,
      min: 0,
    },

    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    totalRatings: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Account verification
    isVerified: {
      type: Boolean,
      default: false,
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },

    lastActiveAt: Date,
  },
  {
    timestamps: true,
  },
);

// One user can have one rider profile per workspace
deliveryBoySchema.index(
  {
    workspaceId: 1,
    userId: 1,
  },
  {
    unique: true,
  },
);

// Employee ID unique within workspace
deliveryBoySchema.index(
  {
    workspaceId: 1,
    employeeId: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      employeeId: { $type: "string" },
    },
  },
);

// Rider search
deliveryBoySchema.index({
  workspaceId: 1,
  status: 1,
  availability: 1,
});

// Nearby riders
deliveryBoySchema.index({
  currentLocation: "2dsphere",
});

const DeliveryBoy = mongoose.model("DeliveryBoy", deliveryBoySchema);

module.exports = DeliveryBoy;
