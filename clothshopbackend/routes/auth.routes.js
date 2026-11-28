const express = require("express");
const router = express.Router();
const {
  SignupUser,
  SignupAdmin,
  LoginSuperAdmin,
  LoginUser,
  LogoutUser,
} = require("../controllers/auth.controller");
const { apiLimiter } = require("../middlewares/rateLimiter.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
// Register route
router
  .post("/login", apiLimiter, LoginUser)
  .post("/superadmin/login", apiLimiter, LoginSuperAdmin)
  .post("/register", apiLimiter, SignupUser)
  .post("/admin/register", apiLimiter, SignupAdmin)
  .post("/logout", authMiddleware, LogoutUser);

module.exports = router;
