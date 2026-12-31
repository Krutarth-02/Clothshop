// Typo-tolerant text matching used when Elasticsearch is unavailable.

const normalize = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u0900-\u097f\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Damerau-Levenshtein: counts a swapped pair of letters ("tshrit" -> "tshirt") as one edit.
const distance = (a, b) => {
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
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
};

// How many typos we forgive for a word of this length.
const allowedEdits = (length) => (length <= 2 ? 0 : length <= 5 ? 1 : 2);

// Score of one query word against one text word: 0 = no match, higher = better.
const wordScore = (query, word) => {
  if (query === word) return 3;
  if (word.startsWith(query) && query.length >= 2) return 2.4; // still typing: "shir" -> "shirt"
  if (query.length >= 3 && word.includes(query)) return 1.6;
  const edits = Math.min(
    distance(query, word),
    query.length >= 3 ? distance(query, word.slice(0, query.length)) + 0.5 : Infinity, // typo while still typing
  );
  return edits <= allowedEdits(query.length) ? 2 - edits * 0.5 : 0;
};

// Score a whole query against a list of weighted fields. Every query word has to match something.
const fuzzyScore = (query, fields) => {
  const words = normalize(query).split(" ").filter(Boolean);
  if (!words.length) return 0;
  const prepared = fields.map(({ text, weight = 1 }) => ({ words: normalize(text).split(" ").filter(Boolean), weight }));
  let total = 0;
  for (const word of words) {
    let best = 0;
    for (const field of prepared) {
      for (const candidate of field.words) {
        const value = wordScore(word, candidate) * field.weight;
        if (value > best) best = value;
      }
    }
    if (!best) return 0;
    total += best;
  }
  return total;
};

module.exports = { normalize, distance, fuzzyScore };
