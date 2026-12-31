const { searchProducts } = require("../services/elasticsearchService");
const { fallbackSearchProducts } = require("../services/productFallbackSearch");

const { getCache, setCache } = require("../services/redisService");

const generateCacheKey = require("../utils/cacheKey");

// ======================================
// PRODUCT SEARCH
// ======================================

exports.searchProductsController = async (req, res) => {
  try {
    const {
      search = "",
      category,
      workspace,
      minPrice,
      maxPrice,
      sort = "relevance",
    } = req.query;

    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const parsedMinPrice =
      minPrice === undefined ? undefined : Number(minPrice);

    const parsedMaxPrice =
      maxPrice === undefined ? undefined : Number(maxPrice);

    if (
      (parsedMinPrice !== undefined &&
        (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0)) ||
      (parsedMaxPrice !== undefined &&
        (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0)) ||
      (parsedMinPrice !== undefined &&
        parsedMaxPrice !== undefined &&
        parsedMinPrice > parsedMaxPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price range",
      });
    }

    if (!["relevance", "price_low", "price_high", "newest"].includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort option",
      });
    }

    const searchParams = {
      search: String(search).trim().slice(0, 100),
      category,
      workspace,
      minPrice: parsedMinPrice,
      maxPrice: parsedMaxPrice,
      sort,
      page,
      limit,
    };

    const cacheKey = generateCacheKey(searchParams);

    // 1. CHECK REDIS
    let cachedData = null;
    try {
      cachedData = await getCache(cacheKey);
    } catch (error) {
      console.warn("Search cache read failed; searching Elasticsearch:", error.message);
    }

    if (cachedData) {
      return res.status(200).json({
        success: true,
        source: "redis",
        ...cachedData,
      });
    }

    // 2. SEARCH ELASTICSEARCH
    let result;
    let source = "elasticsearch";
    try {
      result = await searchProducts(searchParams);
    } catch (searchError) {
      // Elasticsearch is down: keep search working (with typo tolerance) from MongoDB.
      console.warn("Elasticsearch unavailable; using database search:", searchError.message);
      result = await fallbackSearchProducts(searchParams);
      source = "database";
    }

    const responseData = {
      data: result.products,
      total: result.total,
      categories: result.categories,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };

    // 3. SAVE TO REDIS
    try {
      await setCache(cacheKey, responseData, 60);
    } catch (error) {
      console.warn("Search cache write failed:", error.message);
    }

    res.status(200).json({
      success: true,
      source,
      ...responseData,
    });
  } catch (error) {
    console.error("Search Error:", error);

    res.status(500).json({
      success: false,
      message: "Product search failed",
    });
  }
};
