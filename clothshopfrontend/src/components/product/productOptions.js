import { currencyInfo } from "../../utils/currencies";

const priceFormatters = new Map();
// The store currency shown for prices. The admin panel sets it from the selected workspace; everywhere else is INR.
let displayCurrency = "INR";
const currencyListeners = new Set();
export const getDisplayCurrency = () => displayCurrency;
export const subscribeDisplayCurrency = (callback) => { currencyListeners.add(callback); return () => currencyListeners.delete(callback); };
export const setDisplayCurrency = (code) => {
  const next = code ? String(code).toUpperCase() : "INR";
  if (next === displayCurrency) return;
  displayCurrency = next;
  currencyListeners.forEach((callback) => callback());
};

export function formatPrice(value, options = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) return options.fallback || "—";
  const { fallback: _fallback, ...settings } = options;
  const format = { style: "currency", currency: displayCurrency, maximumFractionDigits: 2, ...settings };
  const key = JSON.stringify(format);
  try {
    if (!priceFormatters.has(key)) priceFormatters.set(key, new Intl.NumberFormat(currencyInfo(format.currency).locale, format));
    return priceFormatters.get(key).format(value);
  } catch { return options.fallback || "—"; }
}

export const productOptions = (value) => {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = [value];
    }
  }
  return [
    ...new Set(
      (Array.isArray(value) ? value : [])
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim()),
    ),
  ];
};

// Keep product photos tied to colour names, never to the swatch's array index.
export const productImages = (product, color) => {
  const selected = String(color || "").trim().toLowerCase();
  const variant = Array.isArray(product.colorImages)
    ? product.colorImages.find((item) => String(item?.color || "").trim().toLowerCase() === selected)
    : null;
  const urls = (images) => [...new Set(images
    .map((image) => typeof image === "string" ? image : image?.url)
    .filter((image) => typeof image === "string" && image.trim())
    .map((image) => image.trim()))];
  const variantImages = urls(Array.isArray(variant?.images) ? variant.images : []);
  if (variantImages.length) return { images: variantImages, matchesColor: true };
  return {
    images: urls([product.image, ...(Array.isArray(product.images) ? product.images : [])]),
    matchesColor: false,
  };
};

const shades = {
  white: "#f5f3ed",
  black: "#242424",
  grey: "#929292",
  gray: "#929292",
  charcoal: "#414449",
  navy: "#23344f",
  blue: "#4479ac",
  skyblue: "#94c8e5",
  lightblue: "#a0c3df",
  midblue: "#557caa",
  indigo: "#354c7e",
  sage: "#9da88c",
  olive: "#737b4b",
  green: "#5e8664",
  khaki: "#b7a276",
  beige: "#d5c3a4",
  cream: "#eee6d2",
  ivory: "#f2ecdb",
  sand: "#caba9d",
  camel: "#b38a5b",
  tan: "#b98b65",
  brown: "#79553b",
  pink: "#dda9ba",
  dustyrose: "#b78391",
  lilac: "#b8a0cf",
  purple: "#8a64a1",
  lavender: "#bca8d7",
  red: "#b74f49",
  maroon: "#743b45",
  burgundy: "#733d4b",
  terracotta: "#bb7258",
  orange: "#d0904b",
  yellow: "#e2c05c",
  gold: "#c5a35b",
  silver: "#b6bcc0",
  teal: "#438382",
  mint: "#b4d0bb",
  peach: "#e7b79a",
};

export const productColor = (value) => {
  const name = String(value || "").trim();
  if (/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(name)) return name;
  return (
    shades[
      name
        .toLowerCase()
        .replace(/floral|patterned|striped/g, "")
        .replace(/[\s_-]/g, "")
    ] || null
  );
};
