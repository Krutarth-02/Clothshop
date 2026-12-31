const rateLimit = require('express-rate-limit');

// Limiter for login / register routes.
// Only failed attempts count, so normal use never gets blocked,
// while brute-force password guessing is still slowed down.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "production" ? 20 : 500, // failed attempts per IP per window (relaxed in dev)
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});

module.exports = { apiLimiter }
