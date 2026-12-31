const Workspace = require("../models/Workspace");
const { withSubscription } = require("../services/subscriptionService");
const fs = require("node:fs/promises");
const path = require("node:path");

const removeUploadedFile = async (filename) => {
  if (!filename) return;
  const filepath = path.join(__dirname, "..", "public", "uploads", path.basename(filename));
  await fs.unlink(filepath).catch(() => {});
};

const removePreviousLocalLogo = async (logo) => {
  if (typeof logo !== "string" || !logo.startsWith("/uploads/")) return;
  await removeUploadedFile(logo.slice("/uploads/".length));
};

// How many workspaces an admin may own: the best "workspaces" limit among the plans
// of the workspaces they already have (Free = 1, Growth = 2, Pro = 5, Business = 10).
const workspaceAllowance = (workspaces) =>
  Math.max(1, ...workspaces.map((item) => withSubscription(item).subscription.limits?.workspaces || 1));

// Create workspace
const createWorkspace = async (req, res) => {
  try {
    const { name, slug, description, logo, language, country, currency } = req.body;

    const owned = await Workspace.find({ owner: req.user._id });
    const allowed = workspaceAllowance(owned);
    if (owned.length >= allowed) {
      return res.status(403).json({
        code: "WORKSPACE_LIMIT",
        limit: allowed,
        count: owned.length,
        message: `Your plan includes ${allowed} workspace${allowed === 1 ? "" : "s"}. Upgrade your subscription to add another.`,
      });
    }

    const existing = await Workspace.findOne({ slug });

    if (existing) {
      return res.status(409).json({
        message: "Workspace slug already exists",
      });
    }

    const workspace = await Workspace.create({
      name,
      slug,
      description,
      logo,
      language: typeof language === "string" ? language.slice(0, 10) : "",
      country: typeof country === "string" ? country.slice(0, 2) : "",
      currency: typeof currency === "string" ? currency.slice(0, 3) : "",
      owner: req.user._id,
      // Every new store starts on the Free plan.
      subscription: { plan: "free", startedAt: new Date() },
    });

    res.status(201).json({
      success: true,
      workspace: withSubscription(workspace),
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get my workspaces
const getMyWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find({
      owner: req.user._id,
    });

    const allowed = workspaceAllowance(workspaces);
    res.status(200).json({
      success: true,
      workspaces: workspaces.map(withSubscription),
      workspaceLimit: allowed,
      canCreate: workspaces.length < allowed,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update an admin's own workspace details and optional local logo upload.
const updateWorkspace = async (req, res) => {
  const uploadedFilename = req.file?.filename;
  try {
    const workspace = req.workspace;
    const { name, slug, description, language, country, currency } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        await removeUploadedFile(uploadedFilename);
        return res.status(400).json({ message: "Workspace name is required." });
      }
      workspace.name = name.trim();
    }

    if (slug !== undefined) {
      const normalizedSlug = String(slug).trim().toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
        await removeUploadedFile(uploadedFilename);
        return res.status(400).json({ message: "Workspace address must use lowercase letters, numbers, and hyphens." });
      }
      const existing = await Workspace.findOne({ slug: normalizedSlug, _id: { $ne: workspace._id } });
      if (existing) {
        await removeUploadedFile(uploadedFilename);
        return res.status(409).json({ message: "Workspace slug already exists." });
      }
      workspace.slug = normalizedSlug;
    }

    if (description !== undefined) workspace.description = String(description).trim();
    if (language !== undefined) workspace.language = String(language).trim().slice(0, 10);
    if (country !== undefined) workspace.country = String(country).trim().slice(0, 2);
    if (currency !== undefined) workspace.currency = String(currency).trim().slice(0, 3);

    const previousLogo = workspace.logo;
    if (uploadedFilename) workspace.logo = `/uploads/${uploadedFilename}`;
    await workspace.save();
    if (uploadedFilename && previousLogo !== workspace.logo) await removePreviousLocalLogo(previousLogo);

    return res.status(200).json({ success: true, workspace: withSubscription(workspace) });
  } catch (error) {
    await removeUploadedFile(uploadedFilename);
    return res.status(500).json({ message: error.message });
  }
};

// Get all workspaces - superadmin
const getAllWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find().populate(
      "owner",
      "fullName email",
    );

    res.status(200).json({
      success: true,
      workspaces,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = { createWorkspace, updateWorkspace, getMyWorkspaces, getAllWorkspaces };
