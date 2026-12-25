// Checks the WhatsApp setup and (optionally) sends one test message, without placing an order.
//   node scripts/testWhatsApp.js                 -> only checks the .env values
//   node scripts/testWhatsApp.js 9876543210      -> also sends a test message to that number
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const { sendOrderCreatedMessage, isWhatsAppConfigured, toWhatsAppNumber } = require("../services/whatsapp.service");

const provider = (process.env.WHATSAPP_PROVIDER || "meta").trim().toLowerCase();
const needs = provider === "twilio"
  ? ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM"]
  : ["WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_ACCESS_TOKEN", "WHATSAPP_GRAPH_VERSION"];

const hints = {
  63015: "That number has not joined the Twilio sandbox (or its 72 hours ran out). Send the 'join …' message to the sandbox number again.",
  20003: "Twilio rejected the Account SID / Auth Token. Copy them again from the Twilio console.",
  131030: "That number is not on your test recipient list. Add it in Meta: WhatsApp > API Setup > To > Manage phone number list.",
  132001: "The template name or language does not exist or is not approved yet. Check WhatsApp Manager > Message templates.",
  190: "The Meta access token is invalid or expired (temporary tokens last 24 hours). Generate a new one.",
};

(async () => {
  console.log(`Provider: ${provider}`);
  const looksPlaceholder = (v) => /^(your_|xx|<|changeme)/i.test(v || "") || /^v?XX\.X$/i.test(v || "");
for (const name of needs) { const v = process.env[name]; console.log(`  ${name}: ${!v ? "MISSING" : looksPlaceholder(v) ? "still the placeholder text — replace it" : "set"}`); }
  if (!isWhatsAppConfigured()) {
    console.log("\nNot configured. Fill in the values above in clothshopbackend/.env (no placeholder text like 'your_access_token' or 'vXX.X'), then run this again.");
    { process.exitCode = 1; return; }
  }
  console.log("\nConfiguration looks valid.");

  const phone = process.argv[2];
  if (!phone) {
    console.log("To send a test message:  node scripts/testWhatsApp.js 9876543210");
    { process.exitCode = 0; return; }
  }
  const to = toWhatsAppNumber(phone);
  if (!to) { console.log(`"${phone}" is not a valid phone number. Use the number with or without the country code (default country code: ${process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || "91"}).`); process.exitCode = 1; return; }

  console.log(`Sending a test message to +${to} ...`);
  try {
    const result = await sendOrderCreatedMessage({ phone, name: "Test Customer", orderNumber: "TEST-ORDER-1" });
    console.log(`Accepted by ${result.provider}. Message id: ${result.messageId}`);
    console.log("Check WhatsApp on that phone. 'Accepted' means the provider took it; delivery can take a few seconds.");
  } catch (error) {
    console.log(`Failed: ${error.message}`);
    const code = (error.message.match(/\((?:Meta |)error (\d+)\)/) || [])[1];
    if (hints[code]) console.log(`Hint: ${hints[code]}`);
    { process.exitCode = 1; return; }
  }
})();
