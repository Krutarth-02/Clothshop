const mongoose = require("mongoose");

// How one workspace's AI assistant looks, sounds and wakes up. One document per workspace, so a change
// made by one store never affects another.
const assistantSettingsSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, unique: true },
    assistantName: { type: String, trim: true, maxlength: 30, default: "Kiku" },
    style: { type: String, enum: ["siri", "google", "bixby", "custom"], default: "custom" }, // which assistant the wake phrase is modelled on
    wakePhrase: { type: String, trim: true, lowercase: true, maxlength: 60, default: "hey kiku" }, // 1 to 4 words
    voiceName: { type: String, trim: true, maxlength: 200, default: "" }, // a voice installed in the user's browser; empty = best match for the language
    language: { type: String, enum: ["en-IN", "en-US", "en-GB", "hi-IN"], default: "en-IN" },
    rate: { type: Number, min: 0.5, max: 1.5, default: 1 }, // speaking speed
    pitch: { type: Number, min: 0.5, max: 1.8, default: 1 },
    speakReplies: { type: Boolean, default: true }, // read answers aloud
    handsFree: { type: Boolean, default: true }, // start listening for the wake phrase when the admin opens
    icon: { type: String, enum: ["sparkles", "bot", "headset", "heart", "message", "zap", "star", "smile"], default: "sparkles" }, // the assistant's button / avatar icon
    accentColor: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: "#0284c7" }, // button, header and message colour
    position: { type: String, enum: ["right", "left"], default: "right" }, // which bottom corner the button sits in
    welcomeMessage: { type: String, trim: true, maxlength: 120, default: "" }, // heading shown in an empty chat; empty = "How can I help with <store>?"
    logoUrl: { type: String, trim: true, maxlength: 300, default: "" }, // the workspace's own assistant image (set by upload only), replaces the icon
    setupCompleted: { type: Boolean, default: false }, // the assistant only appears on the platform after setup
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AssistantSettings", assistantSettingsSchema);
