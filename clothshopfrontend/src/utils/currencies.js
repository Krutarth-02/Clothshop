// Currencies a store can sell in. Prices are never converted: the numbers a store owner enters are
// already in the store's own currency, this only decides how they are written (symbol, separators).
export const CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-IN" },
  { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US" },
  { code: "EUR", symbol: "€", name: "Euro", locale: "de-DE" },
  { code: "GBP", symbol: "£", name: "British Pound", locale: "en-GB" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham", locale: "en-AE" },
  { code: "SAR", symbol: "﷼", name: "Saudi Riyal", locale: "en-SA" },
  { code: "CAD", symbol: "$", name: "Canadian Dollar", locale: "en-CA" },
  { code: "AUD", symbol: "$", name: "Australian Dollar", locale: "en-AU" },
  { code: "NZD", symbol: "$", name: "New Zealand Dollar", locale: "en-NZ" },
  { code: "SGD", symbol: "$", name: "Singapore Dollar", locale: "en-SG" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", locale: "ja-JP" },
  { code: "ZAR", symbol: "R", name: "South African Rand", locale: "en-ZA" },
  { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", locale: "en-BD" },
  { code: "LKR", symbol: "Rs", name: "Sri Lankan Rupee", locale: "en-LK" },
  { code: "NPR", symbol: "Rs", name: "Nepalese Rupee", locale: "en-NP" },
];

export const currencyInfo = (code) => CURRENCIES.find((item) => item.code === code) || CURRENCIES[0];
