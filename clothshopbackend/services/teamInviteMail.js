const { addEmailJob } = require("../queues/emailQueue");

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Best-effort: a mail problem (Redis down, SMTP not set up) must never stop the invite from being saved,
// because the admin can always copy the link. Resolves to true when the email was queued.
const queueInviteEmail = async ({ to, storeName, inviterName, role, link }) => {
  try {
    const subject = `${inviterName || "An admin"} invited you to join ${storeName} on HiFashionHub`;
    const text = [`You have been invited to help run ${storeName} as ${role}.`, "", `Accept the invitation: ${link}`, "", "This link expires in 7 days. If you were not expecting this, you can ignore this email."].join("\n");
    const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;max-width:560px">
      <h2 style="margin:0 0 8px">You're invited to ${escapeHtml(storeName)}</h2>
      <p style="margin:0 0 16px">${escapeHtml(inviterName || "An admin")} invited you to join their team as <strong>${escapeHtml(role)}</strong>.</p>
      <p style="margin:0 0 20px"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#111;color:#fff;text-decoration:none;font-weight:600">Accept invitation</a></p>
      <p style="margin:0;color:#6b7280;font-size:12px">This link expires in 7 days. If you weren't expecting this, you can ignore this email.</p></div>`;
    await Promise.race([
      addEmailJob({ to, subject, text, html }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("queue timed out")), 3000)),
    ]);
    return true;
  } catch (error) {
    console.warn("Team invite email was not queued:", error.message);
    return false;
  }
};

module.exports = { queueInviteEmail };
