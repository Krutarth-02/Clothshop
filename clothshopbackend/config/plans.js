// Subscription plans. The limits mirror the proposed pricing shown in the admin panel.
// `features` is the full list of capabilities a plan unlocks; the frontend locks anything not listed.
const FREE = ["storefront", "products", "inventory", "orders", "cart", "basicAnalytics", "basicAi", "emailSupport"];
const GROWTH = [...FREE, "advancedProducts", "multiWorkspace", "coupons", "customerManagement", "advancedAnalytics", "aiSmartSearch", "aiRecommendations", "basicDelivery", "prioritySupport"];
const PRO = [...GROWTH, "advancedRoles", "advancedInventory", "returnsRefunds", "ownDelivery", "thirdPartyDelivery", "aiCustomerSupport", "aiDescription", "aiOrderAssistant", "aiReviewSentiment", "advancedReports", "apiAccess"];
const BUSINESS = [...PRO, "multiWorkspaceAdvanced", "deliveryAutomation", "aiVisualSearch", "apiAdvanced", "customIntegrations", "dedicatedSupport", "businessAnalytics"];

const PLANS = {
  free: { name: "Free", rank: 0, limits: { products: 100, workspaces: 1, staff: 2, orders: 500, aiCredits: 1000, storageGb: 2 }, features: FREE },
  growth: { name: "Growth", rank: 1, limits: { products: 1000, workspaces: 2, staff: 5, orders: 2500, aiCredits: 5000, storageGb: 10 }, features: GROWTH },
  pro: { name: "Pro", rank: 2, limits: { products: 5000, workspaces: 5, staff: 15, orders: 10000, aiCredits: 15000, storageGb: 50 }, features: PRO },
  business: { name: "Business", rank: 3, limits: { products: 20000, workspaces: 10, staff: 50, orders: 50000, aiCredits: 40000, storageGb: 200 }, features: BUSINESS },
};

const PLAN_IDS = Object.keys(PLANS);
// Stores created before plans existed keep full access until a super admin assigns them a plan.
const LEGACY_PLAN = "business";

module.exports = { PLANS, PLAN_IDS, LEGACY_PLAN };
