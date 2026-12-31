import { useSyncExternalStore } from "react";
import { readStorage, writeStorage } from "../redux/api/baseQueryWithAuth";
import hi from "./hi";
import gu from "./gu";

// Admin panel languages. `ready` languages have a translation file; the rest are shown as "coming soon".
export const LANGUAGES = [
  { code: "en", name: "English", native: "English", sample: "Welcome back", ready: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", sample: "वापसी पर स्वागत है", ready: true },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", sample: "પાછા આવવા બદલ સ્વાગત છે", ready: true },
  { code: "mr", name: "Marathi", native: "मराठी", ready: false },
  { code: "ta", name: "Tamil", native: "தமிழ்", ready: false },
  { code: "es", name: "Spanish", native: "Español", ready: false },
  { code: "fr", name: "French", native: "Français", ready: false },
  { code: "ar", name: "Arabic", native: "العربية", ready: false },
];

// English text is the key: anything without a translation simply stays in English.
const dictionaries = { en: {}, hi, gu };
const KEY = "admin-language";
const listeners = new Set();

const valid = (code) => LANGUAGES.some((item) => item.code === code && item.ready);
const read = () => { const saved = readStorage(KEY, "en"); return valid(saved) ? saved : "en"; };

export const getLanguage = read;
export const setLanguage = (code) => {
  if (!valid(code)) return;
  writeStorage(KEY, code);
  if (typeof document !== "undefined") document.documentElement.lang = code;
  listeners.forEach((callback) => callback());
};

const subscribe = (callback) => { listeners.add(callback); return () => listeners.delete(callback); };
export const useLanguage = () => useSyncExternalStore(subscribe, read, () => "en");

export const translate = (code, text, vars) => {
  let out = dictionaries[code]?.[text] ?? text;
  if (vars) for (const [name, value] of Object.entries(vars)) out = out.split(`{${name}}`).join(String(value));
  return out;
};

// const t = useT();  t("Dashboard")  t("{n} days left", { n: 3 })
export function useT() {
  const code = useLanguage();
  return (text, vars) => translate(code, text, vars);
}
