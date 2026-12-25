// Four plans: Free, Growth, Pro, Business. Proposed SaaS pricing (INR, excluding taxes). These are suggested starting values, not existing product entitlements.
export const inr = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
export const YEARLY_MONTHS_CHARGED = 10; // pay for 10 months, get 12 => 16.7% saving
export const yearlySaving = Math.round((2 / 12) * 1000) / 10; // 16.7

export const plans = [
  { id: "free", name: "Free", monthly: 0, badge: null,
    limits: { products: 100, workspaces: 1, staff: 2, orders: 500, aiCredits: 1000, storageGb: 2 },
    features: ["Storefront and custom branding", "Product and inventory management", "Order management", "Cart and wishlist", "Basic analytics", "Basic AI Shopping Assistant", "Email support"] },
  { id: "growth", name: "Growth", monthly: 2499, badge: null,
    limits: { products: 1000, workspaces: 2, staff: 5, orders: 2500, aiCredits: 5000, storageGb: 10 },
    features: ["Everything in Free", "Multiple workspaces", "Coupons and discount management", "Customer management and reviews", "Advanced analytics", "AI Shopping Assistant", "AI Smart Product Search", "AI Product Recommendations", "Basic delivery management", "Priority support"] },
  { id: "pro", name: "Pro", monthly: 4999, badge: "Most popular",
    limits: { products: 5000, workspaces: 5, staff: 15, orders: 10000, aiCredits: 15000, storageGb: 50 },
    features: ["Everything in Growth", "Advanced role permissions", "Advanced inventory management", "Returns and refunds", "Own delivery staff management", "Third-party delivery integration", "AI Customer Support (RAG)", "AI Description Generator", "AI Order Assistant", "AI Review Sentiment Analysis", "Advanced reports and exports", "Priority support"] },
  { id: "business", name: "Business", monthly: 9999, badge: "Enterprise-ready",
    limits: { products: 20000, workspaces: 10, staff: 50, orders: 50000, aiCredits: 40000, storageGb: 200 },
    features: ["Everything in Pro", "Advanced multi-workspace management", "Advanced delivery automation", "AI Visual Product Search", "All 8 AI features", "Advanced API and webhook access", "Custom integrations", "Dedicated account support", "Advanced business analytics"] },
];

export const priceFor = (plan, cycle) => plan.monthly === 0
  ? { perMonth: 0, billed: "No payment needed", free: true }
  : cycle === "yearly"
  ? { perMonth: Math.round((plan.monthly * YEARLY_MONTHS_CHARGED) / 12), billed: `Billed yearly · ${inr(plan.monthly * YEARLY_MONTHS_CHARGED)}` }
  : { perMonth: plan.monthly, billed: "Billed monthly" };

export const limitRows = [
  ["products", "Products"], ["workspaces", "Workspaces"], ["staff", "Staff members"], ["orders", "Orders / month"], ["aiCredits", "AI credits / month"], ["storageGb", "Storage"],
];
export const formatLimit = (key, value) => (key === "storageGb" ? `${value} GB` : value.toLocaleString("en-IN"));

// true = included, false = not included, string = level / amount
export const featureRows = [
  ["Online storefront", [true, true, true, true]],
  ["Product management", ["Basic", "Advanced", "Advanced", "Advanced"]],
  ["Inventory management", ["Basic", "Advanced", "Advanced", "Advanced"]],
  ["Multiple workspaces", ["1", "2", "5", "10"]],
  ["Staff management", ["2", "5", "15", "50"]],
  ["Customer management", [true, true, true, true]],
  ["Coupons and offers", ["Basic", "Advanced", "Advanced", "Advanced"]],
  ["Orders and payments", [true, true, true, true]],
  ["Returns and refunds", [false, "Basic", "Advanced", "Advanced"]],
  ["Analytics", ["Basic", "Advanced", "Advanced", "Custom"]],
  ["Delivery management", ["Basic", "Basic", "Advanced", "Advanced"]],
  ["API and webhooks", [false, false, "Basic", "Advanced"]],
  ["Custom integrations", [false, false, false, true]],
];

// Follows the plan cards above (e.g. AI Order Assistant is listed from Pro up).
export const aiRows = [
  ["AI Shopping Assistant", [true, true, true, true]],
  ["AI Smart Product Search", [false, true, true, true]],
  ["AI Recommendations", [false, true, true, true]],
  ["AI Customer Support (RAG)", [false, false, true, true]],
  ["AI Description Generator", [false, false, true, true]],
  ["AI Visual Search", [false, false, false, true]],
  ["AI Review Sentiment", [false, false, true, true]],
  ["AI Order Assistant", [false, false, true, true]],
];

export const extraLimitRows = [
  ["Product variants", ["500", "5,000", "25,000", "100,000"]],
  ["Categories", ["20", "100", "500", "Unlimited*"]],
  ["Staff accounts", ["2", "5", "15", "50"]],
  ["Monthly orders", ["500", "2,500", "10,000", "50,000"]],
  ["Storage", ["2 GB", "10 GB", "50 GB", "200 GB"]],
  ["API requests / month", ["10k", "50k", "250k", "1M"]],
  ["Custom domains", ["1", "1", "3", "10"]],
];

export const topups = [{ credits: 1000, price: 199 }, { credits: 5000, price: 799 }, { credits: 10000, price: 1399 }, { credits: 25000, price: 2999 }];
export const creditRules = [
  "Monthly subscription credits reset every billing month.",
  "Yearly subscribers receive their included credits every month, not all at once.",
  "Top-up credits remain valid for 12 months.",
  "Top-up credits are used after subscription credits that are about to expire.",
  "Unused monthly credits don't roll over.",
  "Admins can see their complete AI usage history.",
];

export const PRICING_NOTE = "All prices are proposed INR pricing, excluding applicable taxes. Feature limits are suggested starting values, not existing product entitlements.";
