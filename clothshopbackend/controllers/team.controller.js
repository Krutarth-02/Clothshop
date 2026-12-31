const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const TeamMember = require("../models/TeamMember");
const User = require("../models/User");
const Workspace = require("../models/Workspace");
const { resolveSubscription } = require("../services/subscriptionService");
const { queueInviteEmail } = require("../services/teamInviteMail");
const getFrontendOrigin = require("../config/frontendOrigin");

const ROLES = ["manager", "staff", "support", "viewer"];
// What each team member can do, by area: none | view | edit. A role gives the defaults; the owner can fine-tune per person.
const AREAS = ["products", "orders", "customers", "delivery", "support", "settings"];
const LEVELS = ["none", "view", "edit"];
const ROLE_DEFAULTS = {
  manager: { products: "edit", orders: "edit", customers: "edit", delivery: "edit", support: "edit", settings: "none" },
  staff: { products: "edit", orders: "edit", customers: "view", delivery: "view", support: "none", settings: "none" },
  support: { products: "none", orders: "view", customers: "view", delivery: "none", support: "edit", settings: "none" },
  viewer: { products: "view", orders: "view", customers: "view", delivery: "view", support: "view", settings: "none" },
};
const effectivePermissions = (member) => ({ ...ROLE_DEFAULTS[member.role], ...(member.permissions || {}) });
const INVITE_DAYS = 7;
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const inviteLink = (token) => `${getFrontendOrigin()}/team/invite/${token}`;
const publicMember = (member) => ({
  _id: member._id, email: member.email, fullName: member.fullName, role: member.role, status: member.status,
  invitedAt: member.invitedAt, acceptedAt: member.acceptedAt, expiresAt: member.expiresAt,
  permissions: effectivePermissions(member), customPermissions: Boolean(member.permissions),
  expired: member.status === "invited" && member.expiresAt ? member.expiresAt.getTime() < Date.now() : false,
});
// The plan decides how many team members a store can have (invited people count too).
const staffLimit = (workspace) => resolveSubscription(workspace).limits?.staff ?? 0;

const newToken = () => {
  const token = crypto.randomBytes(24).toString("hex");
  return { token, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000) };
};

// GET /api/team/:workspaceId/members
exports.listMembers = async (req, res) => {
  try {
    const members = await TeamMember.find({ workspace: req.workspace._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: members.map(publicMember), limit: staffLimit(req.workspace), roles: ROLES });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/team/:workspaceId/invites  { email, role, fullName? }
exports.inviteMember = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const role = ROLES.includes(req.body.role) ? req.body.role : "staff";
    const fullName = String(req.body.fullName || "").trim().slice(0, 120);
    if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ success: false, message: "Enter a valid email address." });
    if (email === String(req.user.email || "").toLowerCase()) return res.status(400).json({ success: false, message: "You are already the owner of this store." });

    const existing = await TeamMember.findOne({ workspace: req.workspace._id, email });
    if (existing?.status === "active") return res.status(409).json({ success: false, message: "This person is already on your team." });

    const limit = staffLimit(req.workspace);
    const used = await TeamMember.countDocuments({ workspace: req.workspace._id });
    if (!existing && used >= limit) {
      return res.status(403).json({ success: false, code: "STAFF_LIMIT", limit, message: `Your plan includes ${limit} team member${limit === 1 ? "" : "s"}. Upgrade your subscription to invite more.` });
    }

    const { token, tokenHash, expiresAt } = newToken();
    const member = existing || new TeamMember({ workspace: req.workspace._id, email });
    Object.assign(member, { role, fullName: fullName || member.fullName, status: "invited", tokenHash, expiresAt, invitedBy: req.user._id, invitedAt: new Date() });
    await member.save();

    const link = inviteLink(token);
    const emailed = await queueInviteEmail({ to: email, storeName: req.workspace.name, inviterName: req.user.fullName, role, link });
    res.status(existing ? 200 : 201).json({ success: true, data: publicMember(member), inviteLink: link, emailed });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/team/:workspaceId/members/:memberId/resend
exports.resendInvite = async (req, res) => {
  try {
    const member = await TeamMember.findOne({ _id: req.params.memberId, workspace: req.workspace._id });
    if (!member) return res.status(404).json({ success: false, message: "Team member not found." });
    if (member.status !== "invited") return res.status(400).json({ success: false, message: "This person has already joined." });
    const { token, tokenHash, expiresAt } = newToken();
    Object.assign(member, { tokenHash, expiresAt, invitedAt: new Date() });
    await member.save();
    const link = inviteLink(token);
    const emailed = await queueInviteEmail({ to: member.email, storeName: req.workspace.name, inviterName: req.user.fullName, role: member.role, link });
    res.json({ success: true, data: publicMember(member), inviteLink: link, emailed });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /api/team/:workspaceId/members/:memberId  { role?, permissions? }   permissions: null = back to the role defaults
exports.updateMember = async (req, res) => {
  try {
    const { role, permissions } = req.body;
    if (role === undefined && permissions === undefined) return res.status(400).json({ success: false, message: "Nothing to change." });
    if (role !== undefined && !ROLES.includes(role)) return res.status(400).json({ success: false, message: "Choose a valid role." });
    let cleaned;
    if (permissions !== undefined && permissions !== null) {
      if (typeof permissions !== "object" || Array.isArray(permissions)) return res.status(400).json({ success: false, message: "Permissions are not valid." });
      cleaned = {};
      for (const area of AREAS) {
        if (permissions[area] === undefined) continue;
        if (!LEVELS.includes(permissions[area])) return res.status(400).json({ success: false, message: "Permissions are not valid." });
        cleaned[area] = permissions[area];
      }
    }
    const member = await TeamMember.findOne({ _id: req.params.memberId, workspace: req.workspace._id });
    if (!member) return res.status(404).json({ success: false, message: "Team member not found." });
    if (role !== undefined) member.role = role;
    if (permissions === null) member.permissions = undefined;
    else if (cleaned) member.permissions = { ...effectivePermissions(member), ...cleaned };
    member.markModified("permissions");
    await member.save();
    res.json({ success: true, data: publicMember(member) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/team/:workspaceId/members/:memberId  (cancels an invite or removes a member)
exports.removeMember = async (req, res) => {
  try {
    const member = await TeamMember.findOneAndDelete({ _id: req.params.memberId, workspace: req.workspace._id });
    if (!member) return res.status(404).json({ success: false, message: "Team member not found." });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const findInvite = async (token) => {
  if (!/^[a-f0-9]{48}$/.test(String(token || ""))) return null;
  const member = await TeamMember.findOne({ tokenHash: hashToken(token), status: "invited" }).select("+tokenHash");
  if (!member || (member.expiresAt && member.expiresAt.getTime() < Date.now())) return null;
  return member;
};

// GET /api/team/invite/:token  (public)
exports.getInvite = async (req, res) => {
  try {
    const member = await findInvite(req.params.token);
    if (!member) return res.status(404).json({ success: false, message: "This invitation is invalid or has expired." });
    const workspace = await Workspace.findById(member.workspace).select("name");
    const hasAccount = Boolean(await User.exists({ email: member.email }));
    res.json({ success: true, data: { email: member.email, role: member.role, fullName: member.fullName, storeName: workspace?.name || "a store", hasAccount } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/team/invite/:token/accept  { fullName, password }  (public)
exports.acceptInvite = async (req, res) => {
  try {
    const member = await findInvite(req.params.token);
    if (!member) return res.status(404).json({ success: false, message: "This invitation is invalid or has expired." });

    let user = await User.findOne({ email: member.email });
    if (!user) {
      const fullName = String(req.body.fullName || "").trim();
      const password = String(req.body.password || "");
      if (!fullName) return res.status(400).json({ success: false, message: "Enter your full name." });
      if (password.length < 8 || Buffer.byteLength(password) > 72) return res.status(400).json({ success: false, message: "Use at least 8 characters and at most 72 bytes for the password." });
      user = await User.create({ fullName, email: member.email, password: await bcrypt.hash(password, 10), role: "staff" });
    }
    Object.assign(member, { status: "active", user: user._id, fullName: member.fullName || user.fullName, acceptedAt: new Date(), tokenHash: undefined, expiresAt: undefined });
    await member.save();
    res.json({ success: true, message: "You have joined the team." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
