const express = require("express");
const router = express.Router();
const {
  getUserProfile,
  deleteAccount,
  updateProfile,
  forgotPassword,
  verifyOtp,
  resetPassword,
  changePassword,
  createAdmin,
  getAllUsers,
  updateUserRole,
  updateUserStatus,

  updateProfilePicture,
  removeProfilePicture,
  listAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} = require("../controllers/user.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const { apiLimiter } = require("../middlewares/rateLimiter.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const upload = require("../middlewares/profilePictureUpload.middleware");
// Get user profile
router
  .get("/profile", authMiddleware, getUserProfile)
  .post("/forgot-password", forgotPassword)
  .post("/verify-otp", verifyOtp)
  .post("/reset-password", resetPassword)
  .put("/update-profile", authMiddleware, updateProfile)
  .delete("/account", authMiddleware, apiLimiter, deleteAccount)
  .patch("/change-password", authMiddleware, changePassword)
  .post("/admins", authMiddleware, authorizeRoles("superadmin"), createAdmin)
  .get("/", authMiddleware, authorizeRoles("superadmin"), getAllUsers)
  .patch("/:userId/role", authMiddleware, authorizeRoles("superadmin"), updateUserRole)
  .patch("/:userId/status", authMiddleware, authorizeRoles("superadmin"), updateUserStatus)
  .get("/addresses", authMiddleware, authorizeRoles("user"), listAddresses)
  .post("/addresses", authMiddleware, authorizeRoles("user"), createAddress)
  .put("/addresses/:addressId", authMiddleware, authorizeRoles("user"), updateAddress)
  .patch("/addresses/:addressId/default", authMiddleware, authorizeRoles("user"), setDefaultAddress)
  .delete("/addresses/:addressId", authMiddleware, authorizeRoles("user"), deleteAddress)
  // Profile picture upload/update
  .patch(
    "/profile/picture",
    authMiddleware,
    upload.single("image"),
    updateProfilePicture,
  )

  // Remove profile picture
  .delete("/profile/picture", authMiddleware, removeProfilePicture);
module.exports = router;
