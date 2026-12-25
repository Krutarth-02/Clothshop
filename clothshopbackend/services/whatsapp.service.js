const { UnrecoverableError } = require("bullmq");

// WhatsApp Cloud API (Meta). Messages are sent from the BullMQ notification worker, never from the order request,
// so a WhatsApp outage can't stop a customer from placing an order.

const PLACEHOLDER = /^(your_|xx|<|changeme)/i;

// Returns the usable configuration, or null when the .env values are missing or still the guide's placeholders.
const readConfig = () => {
  const { WHATSAPP_PHONE_NUMBER_ID: phoneNumberId, WHATSAPP_ACCESS_TOKEN: token, WHATSAPP_GRAPH_VERSION: version } = process.env;
  const valid = /^\d{8,20}$/.test(phoneNumberId || "") && token && !PLACEHOLDER.test(token) && /^v\d+\.\d+$/.test(version || "");
  if (!valid) return null;
  return {
    phoneNumberId,
    token,
    version,
    template: process.env.WHATSAPP_ORDER_TEMPLATE || "order_created",
    language: process.env.WHATSAPP_TEMPLATE_LANG || "en_US",
  };
};

const isWhatsAppConfigured = () => Boolean(readConfig());

// "9876543210", "+91 98765-43210", "09876543210" -> "919876543210" (digits only, with country code).
const toWhatsAppNumber = (raw, defaultCountryCode = process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || "91") => {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 10) digits = defaultCountryCode + digits;
  else if (digits.length === 11 && digits.startsWith("0")) digits = defaultCountryCode + digits.slice(1);
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
};

// Template parameters can't contain line breaks, tabs or long runs of spaces.
const cleanParam = (value, fallback) => String(value || fallback).replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 60) || fallback;

const sendOrderCreatedMessage = async ({ phone, name, orderNumber, orderId }) => {
  const config = readConfig();
  if (!config) return { skipped: true, reason: "WhatsApp is not configured (check WHATSAPP_* in .env)." };

  const to = toWhatsAppNumber(phone);
  if (!to) throw new UnrecoverableError("The customer's phone number is not a valid WhatsApp number.");

  const response = await fetch(`https://graph.facebook.com/${config.version}/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: config.template,
        language: { code: config.language },
        components: [{
          type: "body",
          parameters: [
            { type: "text", text: cleanParam(name, "Customer") },
            { type: "text", text: cleanParam(orderNumber || orderId, "your order") },
          ],
        }],
      },
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data.error?.message || `WhatsApp request failed (${response.status})`;
    // Server errors and rate limits are worth retrying; a bad number, an unapproved template or a test-mode
    // recipient restriction will fail the same way every time.
    if (response.status >= 500 || response.status === 429) throw new Error(detail);
    throw new UnrecoverableError(`${detail}${data.error?.code ? ` (Meta error ${data.error.code})` : ""}`);
  }
  return { skipped: false, messageId: data.messages?.[0]?.id };
};

module.exports = { sendOrderCreatedMessage, isWhatsAppConfigured, toWhatsAppNumber };
