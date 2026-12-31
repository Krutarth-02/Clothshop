const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const { getWhatsAppStatus, getWhatsAppMessages, sendTestMessage } = require("../controllers/whatsapp.controller");

router.use(authMiddleware, authorizeRoles("admin", "superadmin"));

router.get("/status", getWhatsAppStatus);
router.get("/messages", getWhatsAppMessages);
router.post("/test", sendTestMessage);

module.exports = router;
