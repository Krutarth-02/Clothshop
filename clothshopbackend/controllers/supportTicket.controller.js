const fs = require("node:fs/promises");
const path = require("node:path");
const SupportTicket = require("../models/SupportTicket");
const Workspace = require("../models/Workspace");
const User = require("../models/User");
const createNotification = require("../services/notificationService");
const { queueTicketEmails } = require("../services/supportTicketMail");

const uploadDirectory = path.join(__dirname, "..", "public", "uploads");
const removeFiles = (files = []) => Promise.all(files.map((file) => fs.unlink(path.join(uploadDirectory, file.filename)).catch(() => {})));
const newTicketNumber = () => `TKT-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

// POST /api/support/tickets  (multipart: category, subject, details, pageUrl, screenshots[])
const createTicket = async (req, res) => {
  const files = req.files || [];
  try {
    const { category, subject = "", details = "", pageUrl = "" } = req.body || {};
    if (!SupportTicket.CATEGORIES.includes(category)) { await removeFiles(files); return res.status(400).json({ success: false, message: "Choose what kind of problem this is." }); }
    if (subject.trim().length < 4) { await removeFiles(files); return res.status(400).json({ success: false, message: "Add a subject of at least 4 characters." }); }
    if (details.trim().length < 10) { await removeFiles(files); return res.status(400).json({ success: false, message: "Describe the problem in at least 10 characters." }); }

    const workspace = await Workspace.findOne({ owner: req.user._id }).select("_id name");
    const ticket = await SupportTicket.create({
      ticketNumber: newTicketNumber(),
      workspace: workspace?._id,
      createdBy: req.user._id,
      category,
      subject: subject.trim(),
      details: details.trim(),
      pageUrl: String(pageUrl).slice(0, 300),
      screenshots: files.map((file) => `/uploads/${file.filename}`),
    });

    // Let the platform team know (best-effort: a failed notification never fails the ticket).
    const admins = await User.find({ role: "superadmin" }).select("_id").lean().catch(() => []);
    await Promise.all(admins.map((admin) => createNotification({
      recipient: admin._id, actor: req.user._id, workspace: workspace?._id, type: "workspace",
      title: `New support ticket ${ticket.ticketNumber}`,
      message: `${workspace?.name || "A store"}: ${ticket.subject}`,
      data: { ticketId: ticket._id, ticketNumber: ticket.ticketNumber, link: "/superadmin" },
    }).catch(() => {})));

    // Email the ticket (with the pictures attached) to EMAIL_USER, through the email queue.
    const emailed = await queueTicketEmails({ ticket, workspace, creator: req.user, files });
    if (!emailed) console.warn(`Ticket ${ticket.ticketNumber} saved, but no email was queued.`);

    return res.status(201).json({ success: true, message: `Ticket ${ticket.ticketNumber} raised. We'll get back to you soon.`, data: ticket });
  } catch (error) {
    await removeFiles(files);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/support/tickets — the signed-in admin's own tickets (newest first).
const getMyTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ createdBy: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
    return res.json({ success: true, data: tickets });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/support/tickets/all and PATCH /api/support/tickets/:id/status — for the platform (super admin) team.
const getAllTickets = async (req, res) => {
  try {
    const filter = req.query.status && SupportTicket.STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
    const tickets = await SupportTicket.find(filter).sort({ createdAt: -1 }).limit(100).populate("workspace", "name").populate("createdBy", "fullName email").lean();
    return res.json({ success: true, data: tickets });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateTicketStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!SupportTicket.STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Unknown status." });
    const ticket = await SupportTicket.findByIdAndUpdate(req.params.ticketId, { status }, { new: true });
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found." });
    createNotification({ recipient: ticket.createdBy, actor: req.user._id, workspace: ticket.workspace, type: "workspace", title: `Ticket ${ticket.ticketNumber} is ${status.replace("_", " ")}`, message: ticket.subject, data: { ticketId: ticket._id } }).catch(() => {});
    return res.json({ success: true, data: ticket });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createTicket, getMyTickets, getAllTickets, updateTicketStatus };
