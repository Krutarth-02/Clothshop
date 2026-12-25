const { UnrecoverableError } = require("bullmq");

// "Order received" WhatsApp message. Sent from the BullMQ notification worker, never from the order request,
// so a WhatsApp outage can't stop a customer from placing an order.
// Two providers, chosen with WHATSAPP_PROVIDER:
//   twilio  - Twilio WhatsApp (sandbox for testing, no Meta developer app needed)
//   meta    - Meta WhatsApp Cloud API directly (default; needs a Meta app with the WhatsApp use case)

const PLACEHOLDER = /^(your_|xx|<|changeme)/i;
const provider = () => (process.env.WHATSAPP_PROVIDER || "meta").trim().toLowerCase();

// ---- configuration: each returns the usable settings, or null while .env is missing or still placeholders ----
const metaConfig = () => {
  const { WHATSAPP_PHONE_NUMBER_ID: phoneNumberId, WHATSAPP_ACCESS_TOKEN: token, WHATSAPP_GRAPH_VERSION: version } = process.env;
  const valid = /^\d{8,20}$/.test(phoneNumberId || "") && token && !PLACEHOLDER.test(token) && /^v\d+\.\d+$/.test(version || "");
  if (!valid) return null;
  return { phoneNumberId, token, version, template: process.env.WHATSAPP_ORDER_TEMPLATE || "order_created", language: process.env.WHATSAPP_TEMPLATE_LANG || "en_US" };
};

const twilioConfig = () => {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_WHATSAPP_FROM: from } = process.env;
  const valid = /^AC[0-9a-f]{32}$/i.test(sid || "") && token && !PLACEHOLDER.test(token) && token.length >= 20 && /^whatsapp:\+\d{8,15}$/.test((from || "").replace(/\s/g, ""));
  if (!valid) return null;
  return { sid, token, from: from.replace(/\s/g, ""), contentSid: process.env.TWILIO_CONTENT_SID || "" };
};

const isWhatsAppConfigured = () => Boolean(provider() === "twilio" ? twilioConfig() : metaConfig());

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

// Server errors and rate limits are worth retrying; a bad number, an unapproved template or a sandbox
// recipient restriction will fail the same way every time.
const failure = (status, message, code) => {
  if (status >= 500 || status === 429) return new Error(message);
  return new UnrecoverableError(`${message}${code ? ` (error ${code})` : ""}`);
};

const sendViaMeta = async (config, { to, name, orderNumber }) => {
  const response = await fetch(`https://graph.facebook.com/${config.version}/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      // Meta's built-in `hello_world` template has no variables (and needs no approval), so it is sent without any.
      template: { name: config.template, language: { code: config.language }, ...(config.template === "hello_world" ? {} : { components: [{ type: "body", parameters: [{ type: "text", text: name }, { type: "text", text: orderNumber }] }] }) },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw failure(response.status, data.error?.message || `WhatsApp request failed (${response.status})`, data.error?.code);
  return { skipped: false, provider: "meta", messageId: data.messages?.[0]?.id };
};

const sendViaTwilio = async (config, { to, name, orderNumber }) => {
  const form = new URLSearchParams({ From: config.from, To: `whatsapp:+${to}` });
  if (config.contentSid) {
    // Approved Twilio content template with variables {{1}} = name, {{2}} = order number.
    form.set("ContentSid", config.contentSid);
    form.set("ContentVariables", JSON.stringify({ 1: name, 2: orderNumber }));
  } else {
    // Free-form text: fine in the sandbox (after the customer joins it); live accounts need a template.
    form.set("Body", `Hi ${name}, we received your order ${orderNumber}. We'll notify you when its status changes.`);
  }
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${config.sid}:${config.token}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(15_000),
    body: form,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw failure(response.status, data.message || `WhatsApp request failed (${response.status})`, data.code);
  return { skipped: false, provider: "twilio", messageId: data.sid };
};

const sendOrderCreatedMessage = async ({ phone, name, orderNumber, orderId }) => {
  const useTwilio = provider() === "twilio";
  const config = useTwilio ? twilioConfig() : metaConfig();
  if (!config) return { skipped: true, reason: `WhatsApp (${useTwilio ? "Twilio" : "Meta"}) is not configured — check the WhatsApp/Twilio values in .env.` };

  const to = toWhatsAppNumber(phone);
  if (!to) throw new UnrecoverableError("The customer's phone number is not a valid WhatsApp number.");

  const details = { to, name: cleanParam(name, "Customer"), orderNumber: cleanParam(orderNumber || orderId, "your order") };
  return useTwilio ? sendViaTwilio(config, details) : sendViaMeta(config, details);
};

module.exports = { sendOrderCreatedMessage, isWhatsAppConfigured, toWhatsAppNumber };
