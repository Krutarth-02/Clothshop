const Workspace = require("../models/Workspace");
const Product = require("../models/Product");
const { resolveSubscription } = require("../services/subscriptionService");

const workspaceIdOf = (req) => req.workspace?._id || req.user?.workspaceId || req.params?.workspaceId || req.headers?.["x-workspace-id"] || req.query?.workspaceId;

const loadSubscription = async (req) => {
  if (req.subscription) return req.subscription;
  const id = workspaceIdOf(req);
  if (!id) return null;
  const workspace = req.workspace?.subscription !== undefined || req.workspace?.createdAt ? req.workspace : await Workspace.findById(id).select("subscription createdAt");
  if (!workspace) return null;
  req.subscription = resolveSubscription(workspace);
  return req.subscription;
};

const denied = (res, code, message, extra = {}) => res.status(403).json({ success: false, code, message, ...extra });

// Blocks a store admin from a feature their plan doesn't include. Super admins and non-admin roles pass through.
const requireFeature = (feature) => async (req, res, next) => {
  try {
    if (req.user?.role !== "admin") return next();
    const subscription = await loadSubscription(req);
    if (!subscription || subscription.features.includes(feature)) return next();
    return denied(res, "PLAN_FEATURE_LOCKED", subscription.locked
      ? "Your plan has expired. Renew to use this feature."
      : `This feature isn't included in your ${subscription.effectivePlanName} plan. Upgrade to unlock it.`, { feature });
  } catch (error) {
    return next(error);
  }
};

// Stops product creation when the plan's product limit is reached (or the plan is locked).
const enforceProductLimit = async (req, res, next) => {
  try {
    if (req.user?.role !== "admin") return next();
    const subscription = await loadSubscription(req);
    if (!subscription) return next();
    if (subscription.locked) return denied(res, "PLAN_EXPIRED", "Your plan has expired. Renew to add products.");
    const limit = subscription.limits.products;
    const count = await Product.countDocuments({ workspace: workspaceIdOf(req) });
    if (count >= limit) {
      return denied(res, "PLAN_LIMIT_REACHED", `Your ${subscription.effectivePlanName} plan allows up to ${limit.toLocaleString("en-IN")} products. Upgrade to add more.`, { limit, count });
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { requireFeature, enforceProductLimit };
