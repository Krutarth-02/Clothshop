const { redisClient } = require("../config/redis");

const CACHE_TTL = 60; // seconds

// GET CACHE
exports.getCache = async (key) => {
  const data = await redisClient.get(key);

  if (!data) {
    return null;
  }

  return JSON.parse(data);
};

// SET CACHE
exports.setCache = async (key, data, ttl = CACHE_TTL) => {
  await redisClient.set(key, JSON.stringify(data), {
    EX: ttl,
  });
};

// DELETE CACHE
exports.deleteCache = async (key) => {
  await redisClient.del(key);
};

// CLEAR PRODUCT SEARCH CACHE
exports.clearProductSearchCache = async () => {
  let cursor = "0";

  do {
    const result = await redisClient.scan(cursor, {
      MATCH: "product-search:*",
      COUNT: 100,
    });

    cursor = result.cursor;

    if (result.keys.length) {
      await redisClient.del(result.keys);
    }
  } while (cursor !== "0");
};
