const mongoose = require("mongoose");

const savedAddressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 40, default: "Home" },
    fullName: { type: String, required: true, trim: true, maxlength: 200 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    addressLine: { type: String, required: true, trim: true, maxlength: 300 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    pincode: { type: String, required: true, trim: true, maxlength: 20 },
    country: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: "India",
    },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const UserSchema = mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: function () {
        return !this.isGoogleUser && !this.isFacebookUser;
      },
    },
    role: {
      type: String,
      enum: ["user", "admin", "super_admin", "delivery_boy", "staff"],
      default: "user",
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true,
    },
    sessionVersion: { type: Number, default: 0, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiry: { type: Date, select: false },
    firstLoginAt: { type: Date },
    lastLoginAt: { type: Date },
    city: { type: String },
    country: { type: String },
    phone: { type: String },
    // Customer agreed to get order updates on WhatsApp (asked at checkout). Never message anyone without this.
    whatsappOptIn: { type: Boolean, default: false },
    addresses: { type: [savedAddressSchema], default: [] },
    image: { type: String, default: "" },
    rememberMe: { type: Boolean, default: false },
    otp: { type: String },
    otpExpiry: { type: Date },
    isOtpVerified: {
      type: Boolean,
      default: false,
    },
    isGoogleUser: {
      type: Boolean,
      default: false,
    },
    isFacebookUser: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

// Preserve profile photos from documents created before image became the single field.
UserSchema.pre("init", function migrateLegacyProfileImage(document) {
  if (!document.image && document.profilePicture?.url)
    document.image = document.profilePicture.url;
  delete document.profilePicture;
});

module.exports = mongoose.model("User", UserSchema);
