const mongoose = require("mongoose");
const Product = require("../models/Product");
const Workspace = require("../models/Workspace");

const {
  indexProduct,
  removeProduct,
} = require("../services/elasticsearchService");
const { addProductJob } = require("../queues/productQueue");
const { addAIJob } = require("../queues/aiQueue");

const { clearProductSearchCache } = require("../services/redisService");
const cloudinary = require("../config/cloudinary");
const fsp = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const MAX_PRODUCT_IMAGES = 10;
// A list of image URLs (or one legacy "image" string) -> unique, trimmed, at most 10.
const cleanImages = (images, single) => {
  const list = Array.isArray(images) ? images : single ? [single] : [];
  return [...new Set(list.map((value) => String(value || "").trim()).filter(Boolean))].slice(0, MAX_PRODUCT_IMAGES);
};

const hasCloudinary = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
const EXTENSIONS = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storeImage = async (file, workspaceId, req) => {
  if (hasCloudinary()) {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({ folder: `clothshop/products/${workspaceId}`, resource_type: "image" }, (error, result) => (error ? reject(error) : resolve(result.secure_url))).end(file.buffer);
    });
  }
  // No Cloudinary keys: keep the file on this server and return a full URL the storefront can load.
  const directory = path.join(__dirname, "..", "public", "uploads");
  await fsp.mkdir(directory, { recursive: true });
  const name = `product-${randomUUID()}${EXTENSIONS[file.mimetype] || ".img"}`;
  await fsp.writeFile(path.join(directory, name), file.buffer);
  return `${req.protocol}://${req.get("host")}/uploads/${name}`;
};

// POST /api/products/workspace/:workspaceId/images — upload up to 10 photos at once; returns their URLs (nothing is attached to a product yet).
const uploadProductImages = async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ success: false, message: "Choose at least one image." });
    const results = await Promise.allSettled(files.map((file) => storeImage(file, String(req.workspace._id), req)));
    const urls = results.filter((item) => item.status === "fulfilled").map((item) => item.value);
    if (!urls.length) return res.status(502).json({ success: false, message: "The images could not be uploaded. Please try again." });
    return res.status(201).json({ success: true, data: { urls, failed: files.length - urls.length } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Helper: Admin ke owned workspace IDs
const getAdminWorkspaceIds = async (userId) => {
  const workspaces = await Workspace.find({
    owner: userId,
    status: "active",
  }).select("_id");

  return workspaces.map((workspace) => workspace._id);
};

// Helper: Elasticsearch sync
const syncProduct = async (productId) => {
  try {
    await addProductJob(productId);

    return true;
  } catch (error) {
    console.error("Product queue error:", error.message);

    return false;
  }
};

// 1. CREATE PRODUCT - ADMIN
const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      stock,
      category,
      images,
      image,
      color,
      size,
      workspace,
    } = req.body;

    if (
      !name ||
      !description ||
      price == null ||
      stock == null ||
      typeof category !== "string" ||
      !category.trim() ||
      !workspace
    ) {
      return res.status(400).json({
        success: false,
        message: "All required product fields must be provided",
      });
    }

    if (!mongoose.isValidObjectId(workspace)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or stock",
      });
    }

    const workspaceData = await Workspace.findOne({
      _id: workspace,
      owner: req.user._id,
      status: "active",
    });

    if (!workspaceData) {
      return res.status(403).json({
        success: false,
        message: "You cannot create products in this workspace",
      });
    }

    const product = await Product.create({
      name: name.trim(),
      description,
      price: Number(price),
      stock: Number(stock),
      category,
      color: Array.isArray(color)
        ? [
            ...new Set(
              color.map((value) => String(value).trim()).filter(Boolean),
            ),
          ]
        : [],
      size: Array.isArray(size)
        ? [
            ...new Set(
              size.map((value) => String(value).trim()).filter(Boolean),
            ),
          ]
        : [],
      images: cleanImages(images, image),
      image: cleanImages(images, image)[0] || "",
      isActive: true,
      workspace: workspaceData._id,
      createdBy: req.user._id,
    });
    const jobQueued = await syncProduct(product._id);
    addAIJob("generate-description", { productId: product._id.toString() })
      .catch((error) => console.error("AI job enqueue failed:", error.message));

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
      jobQueued,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. GET ALL ACTIVE PRODUCTS - PUBLIC
const getAllProducts = async (req, res) => {
  try {
    const {
      search: searchTerm,
      category,
      workspace,
      minPrice,
      maxPrice,
      sort = "newest",
      page = 1,
      limit = 12,
    } = req.query;
    const search = searchTerm || req.query.keyword;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

    const filter = {
      isActive: { $ne: false },
    };

    if (category) {
      filter.category = category;
    }

    if (workspace) {
      if (!mongoose.isValidObjectId(workspace)) {
        return res.status(400).json({
          success: false,
          message: "Invalid workspace ID",
        });
      }
      filter.workspace = workspace;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        filter.price.$gte = Number(minPrice);
      }

      if (maxPrice !== undefined) {
        filter.price.$lte = Number(maxPrice);
      }

      if (
        Object.values(filter.price).some((value) => !Number.isFinite(value)) ||
        (filter.price.$gte !== undefined && filter.price.$gte < 0) ||
        (filter.price.$lte !== undefined && filter.price.$lte < 0) ||
        (filter.price.$gte !== undefined &&
          filter.price.$lte !== undefined &&
          filter.price.$gte > filter.price.$lte)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid price range",
        });
      }
    }

    // Public products only from active workspaces
    const activeWorkspaces = await Workspace.find({
      status: "active",
    }).distinct("_id");

    filter.workspace = filter.workspace
      ? {
          $in: activeWorkspaces.filter(
            (id) => id.toString() === filter.workspace.toString(),
          ),
        }
      : { $in: activeWorkspaces };

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      priceLow: { price: 1 },
      priceHigh: { price: -1 },
    };

    const sortBy = sortOptions[sort] || sortOptions.newest;

    let products;

    if (search && search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    const totalProducts = await Product.countDocuments(filter);

    products = await Product.find(filter)
      .populate("workspace", "name slug logo")
      .sort(sortBy)
      .skip((pageNumber - 1) * pageLimit)
      .limit(pageLimit);

    return res.status(200).json({
      success: true,
      data: products,
      count: products.length,
      totalProducts,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / pageLimit),
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. GET SINGLE PRODUCT - PUBLIC
const getProductById = async (req, res) => {
  try {
    const productId = req.params.productId || req.params.id;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: { $ne: false },
    }).populate("workspace", "name slug logo status");

    if (!product || product.workspace?.status !== "active") {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. GET ADMIN WORKSPACE PRODUCTS
const getWorkspaceProducts = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { page = 1, limit = 12, search } = req.query;

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid workspace ID",
      });
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      owner: req.user._id,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "Workspace access denied",
      });
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

    const filter = {
      workspace: workspaceId,
      isActive: { $ne: false },
    };

    if (search?.trim()) {
      filter.name = {
        $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageLimit)
        .limit(pageLimit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      totalProducts,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / pageLimit),
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. UPDATE PRODUCT - ADMIN
const updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "price",
      "stock",
      "category",
      "image",
      "images",
      "color",
      "size",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.name !== undefined) {
      if (typeof updates.name !== "string" || !updates.name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Product name is required",
        });
      }
      updates.name = updates.name.trim();
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);

      if (!Number.isFinite(updates.price) || updates.price < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid price",
        });
      }
    }

    if (updates.stock !== undefined) {
      updates.stock = Number(updates.stock);

      if (!Number.isInteger(updates.stock) || updates.stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid stock",
        });
      }
    }

    if (
      updates.category !== undefined &&
      (typeof updates.category !== "string" || !updates.category.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Category is required",
      });
    }

    if (updates.category !== undefined)
      updates.category = updates.category.trim();

    for (const field of ["color", "size"]) {
      if (updates[field] !== undefined) {
        if (
          !Array.isArray(updates[field]) ||
          updates[field].some((value) => typeof value !== "string")
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} must be a list of text values`,
          });
        }
        updates[field] = [
          ...new Set(
            updates[field].map((value) => value.trim()).filter(Boolean),
          ),
        ];
      }
    }

    if (updates.images !== undefined && !Array.isArray(updates.images)) {
      return res.status(400).json({
        success: false,
        message: "Images must be an array",
      });
    }
    if (updates.images !== undefined) {
      updates.images = cleanImages(updates.images);
      updates.image = updates.images[0] || "";
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const workspace = await Workspace.findOne({
      _id: product.workspace,
      owner: req.user._id,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this product",
      });
    }

    Object.assign(product, updates);
    await product.save();

    const jobQueued = await syncProduct(product._id);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
      jobQueued,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 6. DELETE PRODUCT - ADMIN
const deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const workspace = await Workspace.findOne({
      _id: product.workspace,
      owner: req.user._id,
    });

    if (!workspace) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this product",
      });
    }

    // Soft delete to preserve order history
    product.isActive = false;
    await product.save();
    const jobQueued = await syncProduct(product._id);

    try {
      await removeProduct(product._id);
      await clearProductSearchCache();
    } catch (error) {
      console.error("Product index removal error:", error.message);
    }

    return res.status(200).json({
      success: true,
      message: "Product deactivated successfully",
      jobQueued,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 7. GET ALL PRODUCTS - SUPERADMIN
const getAllProductsSuperAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 20, workspace, status } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 20));

    const filter = {};

    if (workspace) {
      if (!mongoose.isValidObjectId(workspace)) {
        return res.status(400).json({
          success: false,
          message: "Invalid workspace ID",
        });
      }
      filter.workspace = workspace;
    }

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .populate("workspace", "name slug status owner")
        .populate("createdBy", "fullName email")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageLimit)
        .limit(pageLimit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      totalProducts,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / pageLimit),
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 8. SUPERADMIN UPDATE PRODUCT STATUS
const updateProductStatus = async (req, res) => {
  try {
    const { productId } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
    }

    const product = await Product.findByIdAndUpdate(
      productId,
      { isActive },
      { new: true, runValidators: true },
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    await syncProduct(product._id);

    return res.status(200).json({
      success: true,
      message: "Product status updated",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  uploadProductImages,
  createProduct,
  getAllProducts,
  getProductById,
  getWorkspaceProducts,
  updateProduct,
  deleteProduct,
};
