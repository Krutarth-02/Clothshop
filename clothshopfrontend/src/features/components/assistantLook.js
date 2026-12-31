import { Bot, Headphones, Heart, MessageCircle, Smile, Sparkles, Star, Zap } from "lucide-react";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";

// The icons a workspace can pick for its assistant, and helpers that turn its colour into CSS variables.
export const ASSISTANT_ICONS = {
  sparkles: { label: "Sparkles", icon: Sparkles },
  bot: { label: "Robot", icon: Bot },
  headset: { label: "Headset", icon: Headphones },
  heart: { label: "Heart", icon: Heart },
  message: { label: "Chat", icon: MessageCircle },
  zap: { label: "Bolt", icon: Zap },
  star: { label: "Star", icon: Star },
  smile: { label: "Smile", icon: Smile },
};
export const ACCENT_SWATCHES = ["#0284c7", "#2563eb", "#7c3aed", "#db2777", "#dc2626", "#ea580c", "#16a34a", "#0f766e", "#334155"];

export const iconFor = (key) => (ASSISTANT_ICONS[key] || ASSISTANT_ICONS.sparkles).icon;

const mix = (hex, amount) => {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#0284c7";
  const channel = (start) => Math.round(parseInt(value.slice(start, start + 2), 16) * (1 - amount) + 255 * amount);
  return `#${[1, 3, 5].map((start) => channel(start).toString(16).padStart(2, "0")).join("")}`;
};

// CSS variables the assistant's styles read (--ai-accent, --ai-accent-2 for the lighter end of gradients, --ai-soft for tints).
export const lookVars = (settings) => {
  const accent = /^#[0-9a-f]{6}$/i.test(settings?.accentColor || "") ? settings.accentColor : "#0284c7";
  return { "--ai-accent": accent, "--ai-accent-2": mix(accent, 0.35), "--ai-soft": mix(accent, 0.9) };
};

// Uploaded files are served by the backend (e.g. /uploads/assistant-….png).
export const assetUrl = (path) => (!path ? "" : /^(https?:|data:|blob:)/i.test(path) ? path : `${apiBaseUrl.replace(/\/api\/?$/, "")}${path.startsWith("/") ? "" : "/"}${path}`);
