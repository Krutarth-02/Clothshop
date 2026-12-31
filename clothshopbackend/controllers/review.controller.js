const mongoose = require("mongoose");

const Review = require("../models/Review");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Workspace = require("../models/Workspace");
const { addAIJob } = require("../queues/aiQueue");
const { analyzeReview } = require("../services/aiService");

// ======================================
// 1. ADD REVIEW
// ======================================

const createReview = async (req, res) => {
  try {
    const { productId, orderId, rating, title, comment } = req.body;

    if (
      !mongoose.isValidObjectId(productId) ||
      !mongoose.isValidObjectId(orderId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product or order ID",
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({
        success: false,
        message: "Review comment is required",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id,
      orderStatus: "delivered",
    });

    if (!order) {
      return res.status(403).json({
        success: false,
        message: "You can review only delivered orders",
      });
    }

    const orderItem = order.items.find(
      (item) => item.product.toString() === productId,
    );

    if (!orderItem) {
      return res.status(403).json({
        success: false,
        message: "Product does not belong to this order",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      workspace: order.workspace,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const review = await Review.create({
      user: req.user._id,
      product: productId,
      workspace: order.workspace,
      order: order._id,
      rating,
      title,
      comment,
      isVerifiedPurchase: true,
    });

    addAIJob("analyze-review", { reviewId: review._id.toString() })
      .catch((error) => console.error("AI job enqueue failed:", error.message));

    res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      data: review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 2. GET PRODUCT REVIEWS
// ======================================

const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {
      product: productId,
      isApproved: true,
      isDeleted: false,
    };

    const [reviews, total, ratingStats] = await Promise.all([
      Review.find(filter)
        .populate("user", "fullName image")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Review.countDocuments(filter),

      Review.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: reviews,
      rating: ratingStats[0] || {
        averageRating: 0,
        totalReviews: 0,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 3. GET MY REVIEWS
// ======================================

const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      user: req.user._id,
      isDeleted: false,
    })
      .populate("product", "name images price")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 4. DELETE MY REVIEW
// ======================================

const deleteMyReview = async (req, res) => {
  try {
    const review = await Review.findOne({
      _id: req.params.reviewId,
      user: req.user._id,
      isDeleted: false,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    review.isDeleted = true;
    await review.save();

    res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 5. ADMIN WORKSPACE REVIEWS
// ======================================

const getWorkspaceReviews = async (req, res) => {
  try {
    const { workspaceId } = req.params;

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

    const reviews = await Review.find({
      workspace: workspaceId,
      isDeleted: false,
    })
      .populate("user", "fullName email")
      .populate("product", "name images")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 5b. ANALYSE UNSCORED REVIEWS WITH OPENAI (admin presses "Run AI analysis")
// ======================================

const ANALYSIS_BATCH = 20;
const SENTIMENTS = ["positive", "neutral", "negative"];

const analyzeWorkspaceReviews = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const workspace = await Workspace.findOne({ _id: workspaceId, owner: req.user._id });
    if (!workspace) return res.status(403).json({ success: false, message: "Workspace access denied" });

    const filter = { workspace: workspaceId, isDeleted: false, $or: [{ sentiment: "" }, { sentiment: { $exists: false } }] };
    const remainingBefore = await Review.countDocuments(filter);
    const batch = await Review.find(filter).sort({ createdAt: -1 }).limit(ANALYSIS_BATCH);

    let analysed = 0;
    let failed = 0;
    let firstError = "";
    for (const review of batch) {
      try {
        const result = await analyzeReview(review.comment);
        const sentiment = String(result?.sentiment || "").toLowerCase();
        if (!SENTIMENTS.includes(sentiment)) throw new Error("The AI returned an unexpected answer.");
        review.sentiment = sentiment;
        review.sentimentSummary = String(result?.summary || "").slice(0, 500);
        await review.save();
        analysed += 1;
      } catch (error) {
        failed += 1;
        firstError ||= error.message;
        // No point hammering OpenAI when the key itself is missing or rejected.
        if (error.status === 503 || error.status === 401) break;
      }
    }

    if (!analysed && failed) {
      return res.status(error503(firstError) ? 503 : 502).json({ success: false, message: error503(firstError) ? "OpenAI is not set up on the server (OPENAI_API_KEY)." : `OpenAI could not analyse the reviews: ${firstError}` });
    }
    res.status(200).json({ success: true, analysed, failed, remaining: Math.max(0, remainingBefore - analysed) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
const error503 = (message) => /OPENAI_API_KEY/.test(message);

// ======================================
// 6. SUPERADMIN ALL REVIEWS
// ======================================

const getAllReviews = async (req, res) => {
  try {
    const filter = {
      isDeleted: false,
    };

    if (req.query.status === "approved") {
      filter.isApproved = true;
    }

    if (req.query.status === "pending") {
      filter.isApproved = false;
    }

    if (req.query.workspaceId) {
      filter.workspace = req.query.workspaceId;
    }

    const reviews = await Review.find(filter)
      .populate("user", "fullName email")
      .populate("product", "name")
      .populate("workspace", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================
// 7. SUPERADMIN APPROVE / HIDE REVIEW
// ======================================

const updateReviewStatus = async (req, res) => {
  try {
    const { isApproved } = req.body;

    if (typeof isApproved !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isApproved must be boolean",
      });
    }

    const review = await Review.findOneAndUpdate(
      {
        _id: req.params.reviewId,
        isDeleted: false,
      },
      { $set: { isApproved } },
      { new: true, runValidators: true },
    );

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Review status updated",
      data: review,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createReview,
  getProductReviews,
  getMyReviews,
  deleteMyReview,
  getWorkspaceReviews,
  analyzeWorkspaceReviews,
  getAllReviews,
  updateReviewStatus,
};
