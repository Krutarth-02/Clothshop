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
  .post("/admins", authorizeRoles("superadmin"), createAdmin)
  .get("/", authorizeRoles("superadmin"), getAllUsers)
  .patch("/:userId/role", authorizeRoles("superadmin"), updateUserRole)
  .patch("/:userId/status", authorizeRoles("superadmin"), updateUserStatus)
  // Profile picture upload/update
  .patch(
    "/profile/picture",
    authMiddleware,
    upload.single("profilePicture"),
    updateProfilePicture,
  )

  // Remove profile picture
  .delete("/profile/picture", authMiddleware, removeProfilePicture);
module.exports = router;
