const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");

const normalize = (body = {}) => {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const slug = (typeof body.slug === "string" && body.slug.trim() ? body.slug : name)
    .trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";
  if (!name || name.length > 100 || !slug || slug.length > 120 || description.length > 500 || image.length > 2048) {
    const error = new Error("Enter a valid category name, slug, description, and image URL.");
    error.statusCode = 400;
    throw error;
  }
  if (typeof body.isActive !== "undefined" && typeof body.isActive !== "boolean") {
    const error = new Error("Category status must be active or inactive.");
    error.statusCode = 400;
    throw error;
  }
  return { name, slug, description, image, ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}) };
};

exports.getWorkspaceCategories = async (req, res) => {
  try {
    const categories = await Category.find({ workspace: req.workspace._id }).sort({ name: 1 }).lean();
    const productCounts = await Product.aggregate([
      { $match: { workspace: req.workspace._id } },
      { $group: { _id: { $toLower: { $trim: { input: "$category" } } }, productCount: { $sum: 1 }, stock: { $sum: "$stock" } } },
    ]);
    const counts = new Map(productCounts.map((entry) => [entry._id, entry]));
    return res.json({ success: true, data: categories.map((category) => ({
      ...category,
      productCount: counts.get(category.name.trim().toLowerCase())?.productCount || 0,
      stock: counts.get(category.name.trim().toLowerCase())?.stock || 0,
    })) });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

exports.createCategory = async (req, res) => {
  try {
    const fields = normalize(req.body);
    const category = await Category.create({ ...fields, workspace: req.workspace._id, createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Category created.", data: category });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "A category with this slug already exists in the workspace." });
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.categoryId)) return res.status(400).json({ success: false, message: "Invalid category ID." });
    const fields = normalize(req.body);
    const category = await Category.findOne({ _id: req.params.categoryId, workspace: req.workspace._id });
    if (!category) return res.status(404).json({ success: false, message: "Category not found." });
    const previousName = category.name;
    Object.assign(category, fields);
    await category.save();
    if (previousName !== category.name) {
      await Product.updateMany({ workspace: req.workspace._id, category: previousName }, { $set: { category: category.name } });
    }
    return res.json({ success: true, message: "Category updated.", data: category });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "A category with this slug already exists in the workspace." });
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.categoryId)) return res.status(400).json({ success: false, message: "Invalid category ID." });
    const category = await Category.findOne({ _id: req.params.categoryId, workspace: req.workspace._id });
    if (!category) return res.status(404).json({ success: false, message: "Category not found." });
    const productCount = await Product.countDocuments({ workspace: req.workspace._id, category: category.name });
    if (productCount) return res.status(409).json({ success: false, message: `Move or remove the ${productCount} product(s) in this category before deleting it.` });
    await category.deleteOne();
    return res.json({ success: true, message: "Category deleted." });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};
