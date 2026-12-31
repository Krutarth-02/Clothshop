const path = require("node:path");
const { addEmailJob } = require("../queues/emailQueue");

const LABELS = {
  ui_fix: "UI fix / design issue", bug: "Bug — something isn't working", orders: "Orders", payments: "Payments", delivery: "Delivery",
  products: "Products & inventory", account: "Account & plan", feature_request: "Feature request", other: "Other",
};
const uploadDirectory = path.join(__dirname, "..", "public", "uploads");
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// For now every ticket email goes to the shop's own mailbox (EMAIL_USER in .env). To notify the super admin accounts
// instead, return their addresses here (User.find({ role: "superadmin" })) — nothing else needs to change.
const ticketRecipients = async () => {
  const address = String(process.env.EMAIL_USER || "").trim().toLowerCase();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address) ? [address] : [];
};

const buildEmail = ({ ticket, workspace, creator, files }) => {
  const category = LABELS[ticket.category] || ticket.category;
  const store = workspace?.name || "Unknown store";
  const who = `${creator?.fullName || "Admin"} <${creator?.email || "no email"}>`;
  const subject = `[Support ${ticket.ticketNumber}] ${category}: ${ticket.subject}`;
  const text = [
    `New support ticket ${ticket.ticketNumber}`, "", `Type: ${category}`, `Store: ${store}`, `Raised by: ${who}`, `Page: ${ticket.pageUrl || "—"}`,
    `Pictures attached: ${files.length}`, "", `Subject: ${ticket.subject}`, "", ticket.details,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0c2a3f;max-width:620px">
    <h2 style="margin:0 0 4px">New support ticket ${escapeHtml(ticket.ticketNumber)}</h2>
    <p style="margin:0 0 16px;color:#6b8398">${escapeHtml(category)} · ${escapeHtml(store)}</p>
    <table style="border-collapse:collapse;margin-bottom:16px">
      <tr><td style="padding:3px 14px 3px 0;color:#6b8398">Raised by</td><td>${escapeHtml(who)}</td></tr>
      <tr><td style="padding:3px 14px 3px 0;color:#6b8398">Page</td><td>${escapeHtml(ticket.pageUrl || "—")}</td></tr>
      <tr><td style="padding:3px 14px 3px 0;color:#6b8398">Pictures</td><td>${files.length ? `${files.length} attached` : "none"}</td></tr>
    </table>
    <h3 style="margin:0 0 6px">${escapeHtml(ticket.subject)}</h3>
    <p style="white-space:pre-wrap;margin:0">${escapeHtml(ticket.details)}</p></div>`;
  const attachments = files.map((file, index) => ({ filename: `screenshot-${index + 1}${path.extname(file.filename) || ".png"}`, path: path.join(uploadDirectory, file.filename) }));
  return { subject, text, html, attachments };
};

// Best-effort: a mail problem (Redis down, no recipients, SMTP not set up) must never stop the ticket from being saved.
// Returns how many emails were queued.
const queueTicketEmails = async ({ ticket, workspace, creator, files = [] }) => {
  try {
    const recipients = await ticketRecipients();
    if (!recipients.length) { console.warn("Support ticket email skipped: EMAIL_USER is not set in .env."); return 0; }
    const mail = buildEmail({ ticket, workspace, creator, files });
    const results = await Promise.allSettled(recipients.map((to) => Promise.race([
      addEmailJob({ to, replyTo: creator?.email, ...mail }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("queue timed out")), 3000)),
    ])));
    results.filter((r) => r.status === "rejected").forEach((r) => console.error("Support ticket email could not be queued:", r.reason?.message));
    return results.filter((r) => r.status === "fulfilled").length;
  } catch (error) {
    console.error("Support ticket email failed:", error.message);
    return 0;
  }
};

module.exports = { queueTicketEmails, buildEmail };
