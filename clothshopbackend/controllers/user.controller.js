const User = require("../models/User");
const { sendEmail } = require("../services/emailService");
const bcrypt = require("bcryptjs");
const {
  randomInt,
  randomBytes,
  createHash,
  createHmac,
} = require("node:crypto");
const {
  ForbiddenError,
  BadRequestError,
  UnauthorizedError,
  ConflictError,
} = require("../utils/errors");

const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select(
      "-password -otp -otpExpiry -isOtpVerified",
    );
    if (!user)
      return next(new UnauthorizedError("Session user no longer exists"));
    res.status(200).json({
      message: "User profile retrieved successfully",
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return next(new BadRequestError("Enter a valid email address."));
    const user = await User.findOne({ email }).collation({
      locale: "en",
      strength: 2,
    });
    if (user) {
      const otp = String(randomInt(100000, 1000000));
      user.otp = createHmac("sha256", process.env.JWT_SECRET)
        .update(`${email}:${otp}`)
        .digest("hex");
      user.otpExpiry = Date.now() + 5 * 60 * 1000;
      user.isOtpVerified = false;
      user.otpAttempts = 0;
      user.resetTokenHash = undefined;
      user.resetTokenExpiry = undefined;
      await user.save();
      await sendEmail(email, "Password Reset OTP", `Your OTP is ${otp}.`);
    }
    return res.json({
      message: "If the account exists, a reset code has been sent.",
    });
  } catch (err) {
    next(err);
  }
};
const resetCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/api/user",
});
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    const normalized =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    if (
      normalized.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    )
      return next(new BadRequestError("Enter a valid email address."));
    if (
      !["string", "number"].includes(typeof otp) ||
      !/^\d{6}$/.test(String(otp))
    )
      return next(new BadRequestError("Enter the six-digit code."));
    const proof = randomBytes(32).toString("hex");
    const user = await User.findOneAndUpdate(
      {
        email: normalized,
        otp: createHmac("sha256", process.env.JWT_SECRET)
          .update(`${normalized}:${otp}`)
          .digest("hex"),
        otpExpiry: { $gt: new Date() },
        otpAttempts: { $lt: 5 },
      },
      {
        $set: {
          isOtpVerified: true,
          otp: null,
          resetTokenHash: createHash("sha256").update(proof).digest("hex"),
          resetTokenExpiry: new Date(Date.now() + 5 * 60000),
        },
      },
    );
    if (!user) {
      await User.updateOne(
        { email: normalized, otpAttempts: { $lt: 5 } },
        { $inc: { otpAttempts: 1 } },
      );
      return next(
        new BadRequestError(
          "Invalid or expired code. Request a new code if needed.",
        ),
      );
    }
    res.cookie("passwordReset", proof, {
      ...resetCookieOptions(),
      maxAge: 5 * 60000,
    });
    res.status(200).json({ message: "OTP verified successfully" });
  } catch (err) {
    next(err);
  }
};
const resetPassword = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    )
      return next(
        new BadRequestError(
          "Use at least 8 characters and at most 72 bytes for your password.",
        ),
      );

    const proof = req.cookies?.passwordReset;
    if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof))
      return next(
        new ForbiddenError("Verify the reset code in this browser first."),
      );
    const normalized =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    if (
      normalized.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    )
      return next(new BadRequestError("Enter a valid email address."));
    const user = await User.findOneAndUpdate(
      {
        email: normalized,
        isOtpVerified: true,
        resetTokenHash: createHash("sha256").update(proof).digest("hex"),
        resetTokenExpiry: { $gt: new Date() },
      },
      {
        $set: {
          password: await bcrypt.hash(password, 12),
          isOtpVerified: false,
        },
        $unset: {
          otp: "",
          otpExpiry: "",
          resetTokenHash: "",
          resetTokenExpiry: "",
        },
        $inc: { sessionVersion: 1 },
      },
    );
    if (!user)
      return next(
        new ForbiddenError("Reset authorization expired or was already used."),
      );
    res.clearCookie("passwordReset", resetCookieOptions());

    res.status(200).json({
      message: "Password reset successful",
    });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user)
      return next(new UnauthorizedError("Session user no longer exists"));
    const updateData = {};
    // Account roles and login history are server-managed.
    for (const field of [
      "fullName",
      "email",
      "city",
      "country",
      "phone",
      "rememberMe",
    ]) {
      if (Object.prototype.hasOwnProperty.call(req.body || {}, field))
        updateData[field] = req.body[field];
    }

    for (const field of ["fullName", "phone", "city", "country"]) {
      if (updateData[field] !== undefined) {
        if (
          typeof updateData[field] !== "string" ||
          updateData[field].length > (field === "fullName" ? 200 : 100)
        )
          return next(new BadRequestError("Enter valid profile details."));
        updateData[field] = updateData[field].trim();
      }
    }
    if (updateData.fullName !== undefined && !updateData.fullName)
      return next(new BadRequestError("Full name is required."));
    if (updateData.email !== undefined) {
      updateData.email =
        typeof updateData.email === "string"
          ? updateData.email.trim().toLowerCase()
          : "";
      if (updateData.email.length > 254)
        return next(new BadRequestError("Enter a valid email."));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updateData.email))
        return next(new BadRequestError("Enter a valid email."));
      const duplicate = await User.findOne({
        email: updateData.email,
        _id: { $ne: user._id },
      })
        .collation({ locale: "en", strength: 2 })
        .select("_id")
        .lean();
      if (duplicate)
        return next(new ConflictError("This email already has an account."));
    }

    if (
      updateData.rememberMe !== undefined &&
      typeof updateData.rememberMe !== "boolean"
    )
      return next(new BadRequestError("Remember me must be true or false."));
    if (req.body?.password) {
      const isMatch = await bcrypt.compare(req.body.password, user.password);
      if (!isMatch) {
        return next(new ForbiddenError("Invalid password"));
      }
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      {
        new: true,
        runValidators: true,
      },
    ).select("-password -otp -otpExpiry -isOtpVerified");
    if (!updatedUser)
      return next(new UnauthorizedError("Account no longer exists"));
    return res
      .status(200)
      .json({ message: "Profile updated", data: updatedUser });
  } catch (err) {
    next(err);
  }
};
const deleteAccount = async (req, res, next) => {
  try {
    const { password, confirmation } = req.body || {};
    if (
      confirmation !== "DELETE" ||
      typeof password !== "string" ||
      !password ||
      password.length > 1024
    )
      return next(
        new BadRequestError(
          "Enter your current password and type DELETE to confirm.",
        ),
      );
    const user = await User.findById(req.user.userId);
    if (!user) return next(new UnauthorizedError("Account no longer exists"));
    if (!user.password || !(await bcrypt.compare(password, user.password)))
      return next(new BadRequestError("Current password is incorrect."));
    // Re-check the password at deletion time to avoid concurrent changes.
    const deleted = await User.findOneAndDelete({
      _id: user._id,
      password: user.password,
    });
    if (!deleted)
      return next(
        new ConflictError("Your account changed. Sign in again and retry."),
      );
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });
    return res.json({ message: "Account deleted" });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Both passwords are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);

    if (isSamePassword) {
      return res.status(400).json({
        message: "New password must be different",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const { search, role, status } = req.query;

    const filter = {};

    // Search by name or email
    if (search?.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        {
          fullName: {
            $regex: escaped,
            $options: "i",
          },
        },
        {
          email: {
            $regex: escaped,
            $options: "i",
          },
        },
      ];
    }

    // Filter by role
    if (["user", "admin", "superadmin"].includes(role)) {
      filter.role = role;
    }

    if (status === "active") filter.status = "active";
    if (["blocked", "suspended"].includes(status)) filter.status = "suspended";

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "Valid isActive value is required",
      });
    }

    const user = await User.findById(userId).select("+sessionVersion");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Cannot block a superadmin
    if (user.role === "superadmin") {
      return res.status(403).json({
        message: "Superadmin status cannot be changed here",
      });
    }

    user.status = isActive ? "active" : "suspended";
    user.sessionVersion = (user.sessionVersion || 0) + 1;

    await user.save();

    res.status(200).json({
      success: true,
      message: isActive
        ? "User activated successfully"
        : "User blocked successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const createAdmin = async (req, res) => {
  try {
    const { fullName, email, password, phone } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.create({
      fullName,
      email: normalizedEmail,
      password: hashedPassword,
      phone,
      role: "admin",
    });

    res.status(201).json({
      success: true,
      message: "Admin created successfully",
      admin: {
        _id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        isActive: admin.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.role === "superadmin") {
      return res.status(403).json({
        message: "Superadmin role cannot be modified",
      });
    }

    user.role = role;

    await user.save();

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

exports.updateProfilePicture = async (req, res) => {
  const uploadedFilename = req.file?.filename;
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Please select an image" });
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    // Cloudinary upload is intentionally disabled; Multer stores this image locally.
    user.image = `/uploads/${uploadedFilename}`;
    await user.save();
    return res.status(200).json({ success: true, message: "Profile image updated successfully", data: { image: user.image } });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Profile picture upload failed" });
  }
};

// ======================================
// REMOVE PROFILE PICTURE
// ======================================

exports.removeProfilePicture = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.image = "";

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture removed successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
module.exports = {
  getUserProfile,
  deleteAccount,
  updateProfile,
  forgotPassword,
  verifyOtp,
  resetPassword,
  changePassword,
  getAllUsers,
  createAdmin,
  updateUserRole,
  updateUserStatus,
};
module.exports.updateProfilePicture = exports.updateProfilePicture;
module.exports.removeProfilePicture = exports.removeProfilePicture;

const normalizeAddress = (body = {}) => {
  const address = {};
  for (const field of ["label", "fullName", "phone", "addressLine", "city", "state", "pincode", "country"]) {
    const value = body[field] ?? (field === "country" ? "India" : field === "label" ? "Home" : "");
    if (typeof value !== "string") throw new BadRequestError("Address fields must be text.");
    address[field] = value.trim();
  }
  for (const field of ["fullName", "phone", "addressLine", "city", "state", "pincode", "country"])
    if (!address[field]) throw new BadRequestError("Complete all required address fields.");
  if (address.label.length > 40 || address.fullName.length > 200 || address.phone.length > 30 || address.addressLine.length > 300 || address.city.length > 100 || address.state.length > 100 || address.pincode.length > 20 || address.country.length > 100)
    throw new BadRequestError("One or more address fields are too long.");
  return address;
};

module.exports.listAddresses = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select("addresses");
    if (!user) return next(new UnauthorizedError("Account no longer exists."));
    return res.json({ success: true, data: user.addresses });
  } catch (error) { next(error); }
};

module.exports.createAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return next(new UnauthorizedError("Account no longer exists."));
    const address = normalizeAddress(req.body);
    address.isDefault = Boolean(req.body?.isDefault) || user.addresses.length === 0;
    if (address.isDefault) user.addresses.forEach((entry) => { entry.isDefault = false; });
    user.addresses.push(address);
    await user.save();
    return res.status(201).json({ success: true, message: "Address saved.", data: user.addresses[user.addresses.length - 1] });
  } catch (error) { next(error); }
};

module.exports.updateAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return next(new UnauthorizedError("Account no longer exists."));
    const address = user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ success: false, message: "Address not found." });
    const updated = normalizeAddress(req.body);
    const makeDefault = Boolean(req.body?.isDefault) || address.isDefault;
    Object.assign(address, updated, { isDefault: makeDefault });
    if (makeDefault) user.addresses.forEach((entry) => { entry.isDefault = entry._id.equals(address._id); });
    await user.save();
    return res.json({ success: true, message: "Address updated.", data: address });
  } catch (error) { next(error); }
};

module.exports.setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return next(new UnauthorizedError("Account no longer exists."));
    const address = user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ success: false, message: "Address not found." });
    user.addresses.forEach((entry) => { entry.isDefault = entry._id.equals(address._id); });
    await user.save();
    return res.json({ success: true, message: "Default address updated.", data: address });
  } catch (error) { next(error); }
};

module.exports.deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return next(new UnauthorizedError("Account no longer exists."));
    const address = user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ success: false, message: "Address not found." });
    const wasDefault = address.isDefault;
    user.addresses.pull({ _id: address._id });
    if (wasDefault && user.addresses.length) user.addresses[0].isDefault = true;
    await user.save();
    return res.json({ success: true, message: "Address removed.", data: user.addresses });
  } catch (error) { next(error); }
};
