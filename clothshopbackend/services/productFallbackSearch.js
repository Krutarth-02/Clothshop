const Product = require("../models/Product");
const Workspace = require("../models/Workspace");
const { fuzzyScore } = require("../utils/fuzzy");

// Typo-tolerant product search straight from MongoDB. Used when Elasticsearch is down or unreachable,
// so a customer who types "tshrit" or "jens" still finds their product.
exports.fallbackSearchProducts = async ({ search, category, workspace, minPrice, maxPrice, sort, page, limit }) => {
  const filter = { isActive: true };
  if (workspace) filter.workspace = workspace;
  if (category) filter.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const activeWorkspaces = await Workspace.find({ status: "active" }).select("name").lean();
  const names = new Map(activeWorkspaces.map((item) => [String(item._id), item.name]));
  filter.workspace = workspace ? (names.has(String(workspace)) ? workspace : null) : { $in: [...names.keys()] };

  const docs = await Product.find(filter).sort({ createdAt: -1 }).limit(2000).lean();
  let rows = docs.map((doc) => ({
    _id: String(doc._id),
    name: doc.name,
    description: doc.description || "",
    price: doc.price,
    stock: doc.stock,
    images: doc.image ? [doc.image] : [],
    category: doc.category ? String(doc.category) : "",
    workspace: String(doc.workspace),
    workspaceName: names.get(String(doc.workspace)) || "",
    isActive: doc.isActive,
    workspaceStatus: "active",
    createdAt: doc.createdAt,
  }));

  if (search) {
    rows = rows
      .map((row) => ({ row, score: fuzzyScore(search, [{ text: row.name, weight: 3 }, { text: row.description, weight: 1 }, { text: row.workspaceName, weight: 1.5 }]) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.row);
  }
  if (sort === "price_low") rows.sort((a, b) => a.price - b.price);
  else if (sort === "price_high") rows.sort((a, b) => b.price - a.price);
  else if (sort === "newest") rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const counts = new Map();
  for (const row of rows) if (row.category) counts.set(row.category, (counts.get(row.category) || 0) + 1);
  return {
    products: rows.slice((page - 1) * limit, page * limit),
    total: rows.length,
    categories: [...counts.entries()].map(([key, doc_count]) => ({ key, doc_count })),
  };
};
