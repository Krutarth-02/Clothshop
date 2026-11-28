const crypto = require("crypto");

const generateCacheKey = (query) => {
  const normalized = JSON.stringify(query);

  const hash = crypto.createHash("sha256").update(normalized).digest("hex");

  return `product-search:${hash}`;
};

module.exports = generateCacheKey;
