// Plan gating rules for the admin panel. The server sends the effective `features` list for each store
// (see backend config/plans.js); anything a page needs that isn't in that list is shown locked.

// feature key -> what to call it and the lowest plan that includes it
export const FEATURE_INFO = {
  advancedProducts: { label: "Advanced product tools", plan: "Growth" },
  multiWorkspace: { label: "Multiple workspaces", plan: "Growth" },
  coupons: { label: "Coupons and discounts", plan: "Growth" },
  customerManagement: { label: "Customer management and reviews", plan: "Growth" },
  advancedAnalytics: { label: "Advanced analytics", plan: "Growth" },
  basicDelivery: { label: "Delivery management", plan: "Growth" },
  advancedInventory: { label: "Advanced inventory management", plan: "Pro" },
  returnsRefunds: { label: "Returns and refunds", plan: "Pro" },
  ownDelivery: { label: "Own delivery staff management", plan: "Pro" },
  advancedReports: { label: "Advanced reports and exports", plan: "Pro" },
};

const SLUG_FEATURES = {
  "products-product-attributes": "advancedProducts",
  "products-product-variants": "advancedProducts",
  "products-product-collections": "advancedProducts",
  "products-bulk-product-actions": "advancedProducts",
  "products-product-import-export": "advancedProducts",
  "inventory-stock-adjustments": "advancedInventory",
  "inventory-stock-history": "advancedInventory",
  "orders-ready-for-dispatch": "basicDelivery",
  "customers-customer-segmentation": "customerManagement",
  "customers-customer-details": "customerManagement",
  "customers-customer-addresses": "customerManagement",
  "customers-customer-purchase-history": "customerManagement",
  "customers-customer-feedback": "customerManagement",
  "delivery-delivery-requests": "basicDelivery",
  "delivery-pickup-management": "basicDelivery",
  "delivery-shipment-tracking": "basicDelivery",
  "delivery-failed-deliveries": "basicDelivery",
  "finance-refund-management": "returnsRefunds",
  "finance-financial-reports": "advancedReports",
  "analytics-product-analytics": "advancedAnalytics",
  "analytics-customer-analytics": "advancedAnalytics",
  "analytics-order-analytics": "advancedAnalytics",
  "analytics-inventory-reports": "advancedInventory",
  "analytics-delivery-reports": "basicDelivery",
  "analytics-export-reports": "advancedReports",
};

// Which feature (if any) a path needs. Billing, help, account and the dashboard are never feature-locked.
export function featureForPath(pathname) {
  const path = String(pathname || "").split("?")[0].replace(/\/+$/, "");
  if (path.startsWith("/admin/m/")) return SLUG_FEATURES[path.slice("/admin/m/".length)] || null;
  if (path === "/admin/customers" || path === "/admin/reviews") return "customerManagement";
  if (path === "/admin/delivery/boys") return "ownDelivery";
  if (path === "/admin/delivery" || path.startsWith("/admin/delivery/")) return "basicDelivery";
  return null;
}

// When a Free plan has expired the store is locked: only these places stay open so the admin can renew.
export function allowedWhenLocked(pathname) {
  const path = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/admin";
  return path === "/admin" || path.startsWith("/admin/m/billing-") || path.startsWith("/admin/m/help-") || path.startsWith("/admin/account") || path === "/admin/notifications";
}

// null when the page is open to this store, otherwise why it is locked.
export function lockReason(subscription, pathname) {
  if (!subscription) return null;
  if (subscription.locked && !allowedWhenLocked(pathname)) return { type: "expired" };
  const feature = featureForPath(pathname);
  if (feature && !subscription.features.includes(feature)) return { type: "feature", feature };
  return null;
}
