const mongoose = require("mongoose");
const Product = require("../../models/Product");
const Order = require("../../models/Order");

const noArgs = (name, description) => ({
  type: "function", name, description,
  parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
  strict: true,
});

const adminTools = [
  noArgs("get_store_overview", "Totals for this store: product count, order counts by status, revenue, low stock count."),
  {
    type: "function",
    name: "list_low_stock_products",
    description: "Products at or below a stock threshold, lowest first.",
    parameters: {
      type: "object",
      properties: { threshold: { type: ["integer", "null"], description: "Default 5" } },
      required: ["threshold"], additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "list_recent_orders",
    description: "Most recent orders, optionally filtered by status.",
    parameters: {
      type: "object",
      properties: {
        status: { type: ["string", "null"], enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", null] },
        limit: { type: ["integer", "null"], description: "Max 20, default 10" },
      },
      required: ["status", "limit"], additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "get_top_selling_products",
    description: "Best-selling products by units sold (excludes cancelled orders).",
    parameters: {
      type: "object",
      properties: { limit: { type: ["integer", "null"], description: "Max 10, default 5" } },
      required: ["limit"], additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "suggest_products",
    description: "Data-driven product suggestions for the store owner. goal=restock: selling well but low stock. goal=promote: plenty of stock but few sales (candidates for discount/featuring). goal=bestsellers: top performers to feature. Each result includes units sold and stock.",
    parameters: {
      type: "object",
      properties: { goal: { type: "string", enum: ["restock", "promote", "bestsellers"] } },
      required: ["goal"], additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "list_products",
    description: "List products in this store with optional filters: price range, category, name keyword, stock. Use for questions like 'products under 500', 'all t-shirts', 'out of stock items', 'cheapest/most expensive'. Returns up to 20.",
    parameters: {
      type: "object",
      properties: {
        minPrice: { type: ["number", "null"], description: "Minimum price in INR" },
        maxPrice: { type: ["number", "null"], description: "Maximum price in INR" },
        category: { type: ["string", "null"], description: "Category name, partial match" },
        search: { type: ["string", "null"], description: "Name keyword" },
        inStockOnly: { type: ["boolean", "null"] },
        sortBy: { type: ["string", "null"], enum: ["price_asc", "price_desc", "stock_asc", "newest", null] },
      },
      required: ["minPrice", "maxPrice", "category", "search", "inStockOnly", "sortBy"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function",
    name: "search_my_products",
    description: "Find products in this store by name keyword.",
    parameters: {
      type: "object",
      properties: { search: { type: "string" } },
      required: ["search"], additionalProperties: false,
    },
    strict: true,
  },
];

const clamp = (value, fallback, max) => Math.min(Math.max(Number(value) || fallback, 1), max);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// workspaceId always comes from the verified request, never from the model.
const makeAdminExecutor = (workspaceId) => {
  const workspace = new mongoose.Types.ObjectId(String(workspaceId));
  return async (name, args) => {
    switch (name) {
      case "get_store_overview": {
        const [productCount, lowStock, byStatus, revenue] = await Promise.all([
          Product.countDocuments({ workspace }),
          Product.countDocuments({ workspace, stock: { $lte: 5 } }),
          Order.aggregate([{ $match: { workspace } }, { $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
          Order.aggregate([
            { $match: { workspace, orderStatus: { $ne: "cancelled" } } },
            { $group: { _id: "$paymentStatus", total: { $sum: "$totalAmount" } } },
          ]),
        ]);
        return {
          productCount,
          lowStockProducts: lowStock,
          ordersByStatus: Object.fromEntries(byStatus.map((row) => [row._id, row.count])),
          revenueByPaymentStatus: Object.fromEntries(revenue.map((row) => [row._id, row.total])),
        };
      }
      case "list_low_stock_products": {
        const threshold = args.threshold ?? 5;
        const products = await Product.find({ workspace, stock: { $lte: threshold } })
          .sort({ stock: 1 }).limit(20).select("name stock price category isActive image").lean();
        return products.map((p) => ({ productId: String(p._id), name: p.name, stock: p.stock, price: p.price, category: p.category, active: p.isActive, image: p.image }));
      }
      case "list_recent_orders": {
        const filter = { workspace, ...(args.status ? { orderStatus: args.status } : {}) };
        const orders = await Order.find(filter)
          .sort({ createdAt: -1 }).limit(clamp(args.limit, 10, 20))
          .select("orderNumber orderStatus paymentStatus paymentMethod totalAmount createdAt items.productName items.quantity").lean();
        return orders.map((o) => ({
          orderNumber: o.orderNumber, status: o.orderStatus, payment: o.paymentStatus, method: o.paymentMethod,
          total: o.totalAmount, placedAt: o.createdAt, items: o.items.map((i) => `${i.productName} x${i.quantity}`),
        }));
      }
      case "get_top_selling_products": {
        const rows = await Order.aggregate([
          { $match: { workspace, orderStatus: { $ne: "cancelled" } } },
          { $unwind: "$items" },
          { $group: { _id: "$items.product", name: { $first: "$items.productName" }, units: { $sum: "$items.quantity" }, revenue: { $sum: "$items.subtotal" } } },
          { $sort: { units: -1 } },
          { $limit: clamp(args.limit, 5, 10) },
        ]);
        return rows.map((r) => ({ productId: String(r._id), name: r.name, unitsSold: r.units, revenue: r.revenue }));
      }
      case "suggest_products": {
        const [products, sales] = await Promise.all([
          Product.find({ workspace, isActive: true }).select("name price stock category image").lean(),
          Order.aggregate([
            { $match: { workspace, orderStatus: { $ne: "cancelled" } } },
            { $unwind: "$items" },
            { $group: { _id: "$items.product", units: { $sum: "$items.quantity" } } },
          ]),
        ]);
        const unitsById = new Map(sales.map((row) => [String(row._id), row.units]));
        const rows = products.map((p) => ({
          productId: String(p._id), name: p.name, price: p.price, stock: p.stock, category: p.category, image: p.image,
          unitsSold: unitsById.get(String(p._id)) || 0,
        }));
        let picked;
        if (args.goal === "restock") picked = rows.filter((r) => r.stock <= 10).sort((a, b) => b.unitsSold - a.unitsSold || a.stock - b.stock);
        else if (args.goal === "promote") picked = rows.filter((r) => r.stock > 10).sort((a, b) => a.unitsSold - b.unitsSold || b.stock - a.stock);
        else picked = rows.filter((r) => r.unitsSold > 0).sort((a, b) => b.unitsSold - a.unitsSold);
        return { goal: args.goal, note: rows.length ? undefined : "No active products in this store.", suggestions: picked.slice(0, 5) };
      }
      case "list_products": {
        const filter = { workspace };
        const price = {};
        if (Number.isFinite(args.minPrice)) price.$gte = args.minPrice;
        if (Number.isFinite(args.maxPrice)) price.$lte = args.maxPrice;
        if (Object.keys(price).length) filter.price = price;
        if (args.category) filter.category = new RegExp(escapeRegex(args.category), "i");
        if (args.search) filter.name = new RegExp(escapeRegex(args.search), "i");
        if (args.inStockOnly) filter.stock = { $gt: 0 };
        const sorts = { price_asc: { price: 1 }, price_desc: { price: -1 }, stock_asc: { stock: 1 }, newest: { createdAt: -1 } };
        const products = await Product.find(filter).sort(sorts[args.sortBy] || { createdAt: -1 })
          .limit(20).select("name price stock category isActive image").lean();
        return { count: products.length, products: products.map((p) => ({ productId: String(p._id), name: p.name, price: p.price, stock: p.stock, category: p.category, active: p.isActive, image: p.image })) };
      }
      case "search_my_products": {
        const products = await Product.find({ workspace, name: new RegExp(escapeRegex(args.search), "i") })
          .limit(10).select("name price stock category isActive image").lean();
        return products.map((p) => ({ productId: String(p._id), name: p.name, price: p.price, stock: p.stock, category: p.category, active: p.isActive, image: p.image }));
      }
      default:
        throw new Error("Unsupported AI tool");
    }
  };
};

module.exports = { adminTools, makeAdminExecutor };
