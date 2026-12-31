const fs = require("node:fs/promises");
const path = require("node:path");
const AssistantSettings = require("../models/AssistantSettings");

// Delete an uploaded assistant image (only files this feature created).
const removeLogoFile = async (logoUrl) => {
  if (typeof logoUrl !== "string" || !/^\/uploads\/assistant-[\w-]+\.(jpg|png|webp)$/.test(logoUrl)) return;
  await fs.unlink(path.join(__dirname, "..", "public", "uploads", path.basename(logoUrl))).catch(() => {});
};

const DEFAULTS = { assistantName: "Kiku", style: "custom", wakePhrase: "hey kiku", voiceName: "", language: "en-IN", rate: 1, pitch: 1, speakReplies: true, handsFree: true, logoUrl: "", icon: "sparkles", accentColor: "#0284c7", position: "right", welcomeMessage: "", setupCompleted: false };
const FIELDS = ["assistantName", "style", "wakePhrase", "voiceName", "language", "rate", "pitch", "speakReplies", "handsFree", "icon", "accentColor", "position", "welcomeMessage", "logoUrl"];
const ICONS = ["sparkles", "bot", "headset", "heart", "message", "zap", "star", "smile"];
const STYLES = ["siri", "google", "bixby", "custom"];
const LANGUAGES = ["en-IN", "en-US", "en-GB", "hi-IN"];

const publicView = (doc) => {
  const source = doc ? doc.toObject() : {};
  return { ...DEFAULTS, ...Object.fromEntries([...FIELDS, "setupCompleted"].filter((key) => source[key] !== undefined).map((key) => [key, source[key]])) };
};

// The wake phrase is spoken aloud, so keep it to 1-4plain words.
const cleanPhrase = (value) => String(value || "").toLowerCase().replace(/[^a-z\u0900-\u097f\s']/g, " ").replace(/\s+/g, " ").trim();

// Returns { values } or { error }.
const validate = (body = {}) => {
  const values = {};
  if (body.assistantName !== undefined) {
    const name = String(body.assistantName).trim();
    if (name.length < 2 || name.length > 30) return { error: "Assistant name must be 2 to 30 characters." };
    values.assistantName = name;
  }
  if (body.wakePhrase !== undefined) {
    const phrase = cleanPhrase(body.wakePhrase);
    const words = phrase.split(" ").filter(Boolean);
    if (words.length < 1 || words.length > 4) return { error: "The wake phrase must be 1 to 4 words, for example \"hey kiku\"." };
    if (words.some((word) => word.length < 2) || phrase.length < 4 || phrase.length > 40) return { error: "Each word of the wake phrase needs at least 2 letters." };
    values.wakePhrase = phrase;
  }
  if (body.style !== undefined) {
    if (!STYLES.includes(body.style)) return { error: "Unknown assistant style." };
    values.style = body.style;
  }
  if (body.language !== undefined) {
    if (!LANGUAGES.includes(body.language)) return { error: "Unsupported language." };
    values.language = body.language;
  }
  if (body.voiceName !== undefined) values.voiceName = String(body.voiceName).trim().slice(0, 200);
  for (const [key, min, max, label] of [["rate", 0.5, 1.5, "Speaking speed"], ["pitch", 0.5, 1.8, "Pitch"]]) {
    if (body[key] === undefined) continue;
    const number = Number(body[key]);
    if (!Number.isFinite(number) || number < min || number > max) return { error: `${label} must be between ${min} and ${max}.` };
    values[key] = Math.round(number * 100) / 100;
  }
  if (body.icon !== undefined) {
    if (!ICONS.includes(body.icon)) return { error: "Unknown icon." };
    values.icon = body.icon;
  }
  if (body.accentColor !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(body.accentColor))) return { error: "Colour must look like #0284c7." };
    values.accentColor = String(body.accentColor).toLowerCase();
  }
  if (body.position !== undefined) {
    if (!["right", "left"].includes(body.position)) return { error: "Position must be left or right." };
    values.position = body.position;
  }
  if (body.welcomeMessage !== undefined) {
    const welcome = String(body.welcomeMessage).trim();
    if (welcome.length > 120) return { error: "The welcome message can be at most 120 characters." };
    values.welcomeMessage = welcome;
  }
  for (const key of ["speakReplies", "handsFree"]) if (body[key] !== undefined) values[key] = body[key] === true || body[key] === "true";
  return { values };
};

// GET /api/assistant/:workspaceId/settings
const getAssistantSettings = async (req, res) => {
  try {
    const doc = await AssistantSettings.findOne({ workspace: req.workspace._id });
    res.json({ success: true, data: publicView(doc) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/assistant/:workspaceId/settings — saving completes the setup, which makes the assistant appear.
const updateAssistantSettings = async (req, res) => {
  try {
    const { values, error } = validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const doc = await AssistantSettings.findOneAndUpdate(
      { workspace: req.workspace._id },
      { $set: { ...values, setupCompleted: true, updatedBy: req.user._id }, $setOnInsert: { workspace: req.workspace._id } },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, message: "Assistant settings saved.", data: publicView(doc) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/assistant/:workspaceId/settings — back to defaults; the assistant hides until set up again.
const resetAssistantSettings = async (req, res) => {
  try {
    const removed = await AssistantSettings.findOneAndDelete({ workspace: req.workspace._id });
    await removeLogoFile(removed?.logoUrl);
    res.json({ success: true, message: "Assistant settings reset.", data: publicView(null) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/assistant/:workspaceId/logo — the workspace's own assistant image (JPG/PNG/WEBP, up to 1 MB).
const uploadAssistantLogo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Choose an image to upload." });
    const logoUrl = `/uploads/${req.file.filename}`;
    const previous = await AssistantSettings.findOne({ workspace: req.workspace._id }).select("logoUrl");
    const doc = await AssistantSettings.findOneAndUpdate(
      { workspace: req.workspace._id },
      { $set: { logoUrl, updatedBy: req.user._id }, $setOnInsert: { workspace: req.workspace._id } },
      { new: true, upsert: true }
    );
    await removeLogoFile(previous?.logoUrl);
    res.json({ success: true, message: "Assistant image updated.", data: publicView(doc) });
  } catch (error) {
    await fs.unlink(req.file?.path || "").catch(() => {});
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/assistant/:workspaceId/logo — back to the chosen icon.
const removeAssistantLogo = async (req, res) => {
  try {
    const before = await AssistantSettings.findOne({ workspace: req.workspace._id }).select("logoUrl");
    const doc = await AssistantSettings.findOneAndUpdate({ workspace: req.workspace._id }, { $set: { logoUrl: "" } }, { new: true });
    await removeLogoFile(before?.logoUrl);
    res.json({ success: true, message: "Assistant image removed.", data: publicView(doc) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAssistantSettings, updateAssistantSettings, resetAssistantSettings, uploadAssistantLogo, removeAssistantLogo, validate, cleanPhrase };
