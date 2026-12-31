const User = require("../models/User");
const Workspace = require("../models/Workspace");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { sendOrderCreatedMessage, isWhatsAppConfigured, toWhatsAppNumber } = require("../services/whatsapp.service");

// GET /api/whatsapp/status — is WhatsApp connected? Never returns tokens or ids.
const getWhatsAppStatus = async (req, res) => {
  try {
    const provider = (process.env.WHATSAPP_PROVIDER || "meta").trim().toLowerCase();
    const [optedInCustomers, sent, failed] = await Promise.all([
      User.countDocuments({ whatsappOptIn: true }),
      WhatsAppMessage.countDocuments({ status: "sent" }),
      WhatsAppMessage.countDocuments({ status: "failed" }),
    ]);
    res.json({
      success: true,
      data: {
        provider,
        configured: isWhatsAppConfigured(),
        template: provider === "meta" ? process.env.WHATSAPP_ORDER_TEMPLATE || "order_created" : "",
        usingTestTemplate: provider === "meta" && process.env.WHATSAPP_ORDER_TEMPLATE === "hello_world",
        optedInCustomers,
        sent,
        failed,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/whatsapp/messages — recent messages for the stores this admin owns (superadmin sees all).
const getWhatsAppMessages = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "admin") {
      const workspaces = await Workspace.find({ owner: req.user._id }).select("_id");
      filter.workspace = { $in: workspaces.map((w) => w._id) };
    }
    const messages = await WhatsAppMessage.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/whatsapp/test — one real message with sample order details to the number the admin types.
const sendTestMessage = async (req, res) => {
  const phone = String(req.body?.phone || "");
  if (!toWhatsAppNumber(phone)) return res.status(400).json({ success: false, message: "Enter a valid mobile number." });
  // Logged like a real message, so it shows in the admin message list (under the admin's first store).
  const store = req.user.role === "admin" ? await Workspace.findOne({ owner: req.user._id }).select("_id") : null;
  const base = { workspace: store?._id, orderNumber: "TEST-0001", customerName: req.user.fullName || "Store admin", phone };
  try {
    const result = await sendOrderCreatedMessage({ phone, name: base.customerName, orderNumber: base.orderNumber });
    await WhatsAppMessage.create({ ...base, status: result.skipped ? "skipped" : "sent", provider: result.provider, providerMessageId: result.messageId, error: result.skipped ? result.reason : undefined }).catch(() => {});
    if (result.skipped) return res.status(400).json({ success: false, message: result.reason });
    res.json({ success: true, message: `Test message accepted by ${result.provider}. Check WhatsApp on that phone.` });
  } catch (error) {
    await WhatsAppMessage.create({ ...base, status: "failed", error: error.message }).catch(() => {});
    res.status(502).json({ success: false, message: error.message });
  }
};

module.exports = { getWhatsAppStatus, getWhatsAppMessages, sendTestMessage };
