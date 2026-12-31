// Typo-tolerant matching for in-page search boxes (mirrors the backend's utils/fuzzy.js).
const normalize = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

// Damerau-Levenshtein distance: a swapped pair of letters counts as a single typo.
function distance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const rows = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) rows[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const allowedEdits = (length) => (length <= 2 ? 0 : length <= 5 ? 1 : 2);

function wordMatches(query, word) {
  if (word.startsWith(query) || (query.length >= 3 && word.includes(query))) return true;
  const edits = Math.min(distance(query, word), query.length >= 3 ? distance(query, word.slice(0, query.length)) : Infinity);
  return edits <= allowedEdits(query.length);
}

// True when every word typed matches some word of `text`, allowing for typos and half-typed words.
export function fuzzyMatch(query, text) {
  const words = normalize(query).split(" ").filter(Boolean);
  if (!words.length) return true;
  const candidates = normalize(text).split(" ").filter(Boolean);
  return words.every((word) => candidates.some((candidate) => wordMatches(word, candidate)));
}
