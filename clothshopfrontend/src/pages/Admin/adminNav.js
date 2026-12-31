import {
  BarChart3, CircleHelp, CreditCard, LayoutDashboard, Megaphone, MessageSquareText, Package, PanelsTopLeft,
  Plug, Receipt, Settings, ShoppingBag, Sparkles, Store, Truck, UsersRound, Users, Warehouse,
} from "lucide-react";
import { adminModules } from "./modules/adminModules";

// Admin sidebar structure. An item with `to` opens a page that exists today; an item without `to`
// opens a module page at /admin/<slug> (a real module when it is registered in modules/adminModules.jsx, otherwise "Coming soon") (no fake data is ever shown for those).
export const adminNavGroups = [
  { id: "store", label: "Store Management", icon: Store, items: [
    { label: "Store Overview" }, { label: "Store Profile" }, { label: "Business Information" }, { label: "Store Branding" },
    { label: "Store Domains" }, { label: "Store SEO" }, { label: "Store Policies" }, { label: "Store Opening Hours" },
  ] },
  { id: "products", label: "Product Management", icon: ShoppingBag, items: [
    { label: "All Products", to: "/admin/products" },
    { label: "Product Categories", to: "/admin/categories" },
    { label: "Product Brands" }, { label: "Product Attributes" }, { label: "Product Variants" },
    { label: "Product Collections" },
    { label: "Product Import / Export" },
  ] },
  { id: "inventory", label: "Inventory Management", icon: Warehouse, items: [
    { label: "Inventory Overview", to: "/admin/inventory" },
    { label: "Low Stock Products" }, { label: "Out of Stock" }, { label: "Stock Adjustments" },
    { label: "Warehouses" }, { label: "Suppliers" }, { label: "Purchase Orders" }, { label: "Stock History" },
  ] },
  { id: "orders", label: "Order Management", icon: Package, items: [
    { label: "All Orders", to: "/admin/orders" },
    { label: "Ready for Dispatch" },
    { label: "Returned Orders" }, { label: "Order Timeline" },
  ] },
  { id: "customers", label: "Customer Management", icon: Users, items: [
    { label: "All Customers", to: "/admin/customers" },
    { label: "Customer Details" }, { label: "Customer Addresses" },
    { label: "Customer Purchase History" }, { label: "Customer Segmentation" }, { label: "Blocked Customers" },
  ] },
  { id: "delivery", label: "Delivery Management", icon: Truck, items: [
    { label: "Delivery Dashboard", to: "/admin/delivery" },
    { label: "Delivery Partners" },
    { label: "Own Delivery Staff", to: "/admin/delivery/boys" },
    { label: "Assign Delivery", to: "/admin/delivery/deliveries" },
    { label: "Delivery Requests" }, { label: "Pickup Management" }, { label: "Shipment Tracking" }, { label: "Delivery Zones" },
    { label: "Delivery Charges", to: "/admin/delivery/charges" },
    { label: "Failed Deliveries" },
  ] },
  { id: "finance", label: "Payment & Finance", icon: CreditCard, items: [
    { label: "Payment Overview", to: "/admin/payments" },
    { label: "Payment Methods" }, { label: "COD Management" }, { label: "Refund Management" }, { label: "Payout History" },
    { label: "Tax Management" }, { label: "Invoices" }, { label: "Financial Reports" },
  ] },
  { id: "marketing", label: "Marketing & Promotions", icon: Megaphone, items: [
    { label: "Marketing Dashboard" }, { label: "Coupons & Discounts" }, { label: "Flash Sales" }, { label: "Promotional Campaigns" },
    { label: "Product Bundles" }, { label: "Referral Programs" }, { label: "Loyalty Programs" }, { label: "Gift Cards" },
    { label: "Abandoned Carts" }, { label: "Email Campaigns" },
  ] },
  { id: "website", label: "Website Management", icon: PanelsTopLeft, items: [
    { label: "Homepage Builder" }, { label: "Hero Banners" }, { label: "Promotional Banners" }, { label: "Navigation Menus" },
    { label: "Landing Pages" }, { label: "Static Pages" }, { label: "Footer Settings" }, { label: "Media Library" }, { label: "Theme Customization" },
  ] },
  { id: "support", label: "Reviews & Support", icon: MessageSquareText, items: [
    { label: "Product Reviews", to: "/admin/reviews" },
    { label: "Customer Feedback" }, { label: "Customer Questions" }, { label: "Support Tickets" },
    { label: "Contact Messages" }, { label: "Return & Replacement Support" },
  ] },
  { id: "ai", label: "AI Management", icon: Sparkles, items: [
    { label: "AI Dashboard" },
    { label: "AI Shopping Assistant", to: "/admin/assistant" },
    { label: "AI Product Recommendations" }, { label: "AI Smart Search" }, { label: "AI Description Generator" },
    { label: "AI Customer Support" }, { label: "AI Review Analysis" }, { label: "AI Settings" },
  ] },
  { id: "analytics", label: "Analytics & Reports", icon: BarChart3, items: [
    { label: "Sales Analytics", to: "/admin/analytics" },
    { label: "Product Analytics" }, { label: "Customer Analytics" }, { label: "Order Analytics" }, { label: "Inventory Reports" },
    { label: "Marketing Analytics" }, { label: "Delivery Reports" }, { label: "Conversion Analytics" }, { label: "Export Reports" },
  ] },
  { id: "team", label: "Team & Staff Management", icon: UsersRound, items: [
    { label: "Team Overview" }, { label: "All Staff" },
  ] },
  { id: "integrations", label: "Integrations", icon: Plug, single: true, items: [{ label: "Integrations" }] },
  { id: "billing", label: "Subscription & Billing", icon: Receipt, items: [
    { label: "Current Plan" }, { label: "Plan Details" }, { label: "Upgrade Plan" }, { label: "Billing History" },
    { label: "AI Credit Balance" }, { label: "Usage Statistics" }, { label: "Workspace Limits" },
  ] },
  { id: "settings", label: "Settings", icon: Settings, items: [
    { label: "General Settings" }, { label: "Currency Settings" }, { label: "Language Settings" },
    { label: "Checkout Settings" },
    { label: "Account Settings", to: "/admin/account/profile" },
  ] },
  { id: "help", label: "Help & Support", icon: CircleHelp, items: [
    { label: "Help Center" }, { label: "Documentation" }, { label: "Contact Support" },
  ] },
];

export const dashboardItem = { label: "Dashboard", to: "/admin", icon: LayoutDashboard };

const slugify = (value) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Resolve every item once: real pages keep their `to`, the rest get a stable /admin/<group>-<item> path.
export const navGroups = adminNavGroups.map((group) => ({
  ...group,
  items: group.items.map((item) => {
    const slug = `${group.id}-${slugify(item.label)}`;
    return { ...item, slug, to: item.to || `/admin/${slug}`, soon: !item.to && !adminModules[slug] };
  }),
}));

export const findNavItem = (slug) => {
  for (const group of navGroups) {
    const item = group.items.find((entry) => entry.slug === slug);
    if (item) return { group, item };
  }
  return null;
};

// An item is active when the path matches and its query (if any) matches. Items without a query only match
// when no filter is applied, so "All Orders" and "Shipped Orders" never light up together.
export const isItemActive = (item, pathname, search) => {
  const [path, query = ""] = item.to.split("?");
  if (pathname !== path) return false;
  const wanted = new URLSearchParams(query);
  const current = new URLSearchParams(search);
  for (const [key, value] of wanted) if (current.get(key) !== value) return false;
  // Status filters are tabs on the page itself, so "All Orders" stays highlighted for every tab.
  if (!query && current.get("new") === "1") return false;
  return true;
};
