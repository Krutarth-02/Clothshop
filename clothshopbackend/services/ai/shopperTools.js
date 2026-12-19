const mongoose = require("mongoose");
const elasticClient = require("../../config/elasticsearch");
const Product = require("../../models/Product");

const shopperTools = [
  {
    type: "function",
    name: "search_products",
    description: "Search active products by keywords and optional price range.",
    parameters: {
      type: "object",
      properties: {
        search: { type: "string", description: "Product search keywords" },
        minPrice: { type: ["number", "null"] },
        maxPrice: { type: ["number", "null"] },
        limit: { type: ["integer", "null"] },
      },
      required: ["search", "minPrice", "maxPrice", "limit"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "get_product_details",
    description: "Get details of one active product by id.",
    parameters: {
      type: "object",
      properties: { productId: { type: "string" } },
      required: ["productId"],
      additionalProperties: false,
    },
    strict: true,
  },
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const clampLimit = (limit) => Math.min(Math.max(Number(limit) || 5, 1), 10);
const publicFields = "name description price stock image category workspace";

const priceFilter = (minPrice, maxPrice) => {
  const price = {};
  if (minPrice != null) price.$gte = minPrice;
  if (maxPrice != null) price.$lte = maxPrice;
  return Object.keys(price).length ? { price } : {};
};

const toResult = (product) => ({
  productId: String(product._id),
  name: product.name,
  description: product.description,
  price: product.price,
  stock: product.stock,
  image: product.image,
  category: product.category,
  store: product.workspace?.name,
});

const searchProducts = async ({ search, minPrice, maxPrice, limit }) => {
  const size = clampLimit(limit);
  let ids = null;
  try {
    const result = await elasticClient.search({
      index: process.env.ELASTICSEARCH_INDEX || "products",
      size,
      query: {
        bool: {
          must: [{ multi_match: { query: search, fields: ["name^3", "description", "workspaceName"], fuzziness: "AUTO" } }],
          filter: [
            { term: { isActive: true } },
            { term: { workspaceStatus: "active" } },
            ...(minPrice != null ? [{ range: { price: { gte: minPrice } } }] : []),
            ...(maxPrice != null ? [{ range: { price: { lte: maxPrice } } }] : []),
          ],
        },
      },
    });
    ids = result.hits.hits.map((hit) => hit._id);
  } catch (error) {
    console.error("Elasticsearch unavailable for AI search, using MongoDB:", error.message);
  }

  const query = ids
    ? { _id: { $in: ids }, isActive: true, ...priceFilter(minPrice, maxPrice) }
    : {
        isActive: true,
        $or: [{ name: new RegExp(escapeRegex(search), "i") }, { description: new RegExp(escapeRegex(search), "i") }],
        ...priceFilter(minPrice, maxPrice),
      };
  const products = await Product.find(query)
    .limit(size)
    .select(publicFields)
    .populate({ path: "workspace", select: "name status", match: { status: "active" } })
    .lean();
  return products.filter((product) => product.workspace).map(toResult);
};

const executeShopperTool = async (name, args) => {
  if (name === "search_products") return searchProducts(args);
  if (name === "get_product_details") {
    if (!mongoose.isObjectIdOrHexString(args.productId)) return { message: "Product not found or unavailable." };
    const product = await Product.findOne({ _id: args.productId, isActive: true })
      .select(publicFields)
      .populate({ path: "workspace", select: "name status", match: { status: "active" } })
      .lean();
    return product?.workspace ? toResult(product) : { message: "Product not found or unavailable." };
  }
  throw new Error("Unsupported AI tool");
};

module.exports = { shopperTools, executeShopperTool };
