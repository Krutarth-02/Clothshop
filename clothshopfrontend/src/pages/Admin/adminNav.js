import {
  BarChart3, Bell, CircleHelp, CreditCard, LayoutDashboard, Megaphone, MessageSquareText, Package, PanelsTopLeft,
  Plug, Receipt, Settings, ShoppingBag, Sparkles, Store, Truck, UsersRound, Users, Warehouse,
} from "lucide-react";
import { adminModules } from "./modules/adminModules";

// Admin sidebar structure. An item with `to` opens a page that exists today; an item without `to`
// opens a module page at /admin/m/<slug> (a real module when it is registered in modules/adminModules.jsx, otherwise "Coming soon") (no fake data is ever shown for those).
export const adminNavGroups = [
  { id: "store", label: "Store Management", icon: Store, items: [
    { label: "Store Overview" }, { label: "Store Profile" }, { label: "Store Settings" }, { label: "Store Branding" },
    { label: "Store Domains" }, { label: "Store SEO" }, { label: "Store Policies" }, { label: "Store Opening Hours" },
  ] },
  { id: "products", label: "Product Management", icon: ShoppingBag, items: [
    { label: "All Products", to: "/admin/products" },
    { label: "Add New Product", to: "/admin/products?new=1" },
    { label: "Product Categories", to: "/admin/categories" },
    { label: "Subcategories" }, { label: "Product Brands" }, { label: "Product Attributes" }, { label: "Product Variants" },
    { label: "Product Collections" },
    { label: "Product Reviews", to: "/admin/reviews" },
    { label: "Product Import / Export" }, { label: "Bulk Product Actions" },
  ] },
  { id: "inventory", label: "Inventory Management", icon: Warehouse, items: [
    { label: "Inventory Overview", to: "/admin/inventory" },
    { label: "Stock Management", to: "/admin/inventory" },
    { label: "Low Stock Products" }, { label: "Out of Stock" }, { label: "Stock Adjustments" }, { label: "Stock Transfers" },
    { label: "Warehouses" }, { label: "Suppliers" }, { label: "Purchase Orders" }, { label: "Stock History" },
  ] },
  { id: "orders", label: "Order Management", icon: Package, items: [
    { label: "All Orders", to: "/admin/orders" },
    { label: "New Orders", to: "/admin/orders?status=pending" },
    { label: "Pending Orders", to: "/admin/orders?status=pending" },
    { label: "Confirmed Orders", to: "/admin/orders?status=confirmed" },
    { label: "Processing Orders", to: "/admin/orders?status=processing" },
    { label: "Ready for Dispatch" },
    { label: "Shipped Orders", to: "/admin/orders?status=shipped" },
    { label: "Delivered Orders", to: "/admin/orders?status=delivered" },
    { label: "Cancelled Orders", to: "/admin/orders?status=cancelled" },
    { label: "Returned Orders" }, { label: "Refund Requests" }, { label: "Order Timeline" },
  ] },
  { id: "customers", label: "Customer Management", icon: Users, items: [
    { label: "All Customers", to: "/admin/customers" },
    { label: "Customer Groups" }, { label: "Customer Details" }, { label: "Customer Addresses" },
    { label: "Customer Purchase History" }, { label: "Customer Segmentation" }, { label: "Blocked Customers" }, { label: "Customer Feedback" },
  ] },
  { id: "delivery", label: "Delivery Management", icon: Truck, items: [
    { label: "Delivery Dashboard", to: "/admin/delivery" },
    { label: "Delivery Partners" },
    { label: "Own Delivery Staff", to: "/admin/delivery/boys" },
    { label: "Assign Delivery", to: "/admin/delivery/deliveries" },
    { label: "Delivery Requests" }, { label: "Pickup Management" }, { label: "Shipment Tracking" }, { label: "Delivery Zones" },
    { label: "Delivery Charges", to: "/admin/delivery/charges" },
    { label: "Failed Deliveries" },
    { label: "Delivery History", to: "/admin/delivery/deliveries" },
  ] },
  { id: "finance", label: "Payment & Finance", icon: CreditCard, items: [
    { label: "Payment Overview", to: "/admin/payments" },
    { label: "All Transactions", to: "/admin/payments" },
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
    { label: "Review Moderation" }, { label: "Customer Questions" }, { label: "Support Tickets" }, { label: "Customer Complaints" },
    { label: "Contact Messages" }, { label: "Return & Replacement Support" },
  ] },
  { id: "ai", label: "AI Management", icon: Sparkles, items: [
    { label: "AI Dashboard" },
    { label: "AI Shopping Assistant", to: "/admin/assistant" },
    { label: "AI Product Recommendations" }, { label: "AI Smart Search" }, { label: "AI Description Generator" },
    { label: "AI Customer Support" }, { label: "AI Review Analysis" }, { label: "AI Usage & Credits" }, { label: "AI Settings" },
  ] },
  { id: "analytics", label: "Analytics & Reports", icon: BarChart3, items: [
    { label: "Sales Analytics", to: "/admin/analytics" },
    { label: "Revenue Analytics", to: "/admin/analytics" },
    { label: "Product Analytics" }, { label: "Customer Analytics" }, { label: "Order Analytics" }, { label: "Inventory Reports" },
    { label: "Marketing Analytics" }, { label: "Delivery Reports" }, { label: "Conversion Analytics" }, { label: "Export Reports" },
  ] },
  { id: "team", label: "Team & Staff Management", icon: UsersRound, items: [
    { label: "Team Overview" }, { label: "Invite Members" }, { label: "All Staff" }, { label: "Roles & Permissions" },
    { label: "Custom Roles" }, { label: "Activity Logs" }, { label: "Staff Invitations" },
  ] },
  { id: "notifications", label: "Notifications", icon: Bell, items: [
    { label: "All Notifications", to: "/admin/notifications" },
    { label: "Order Notifications", to: "/admin/notifications" },
    { label: "Inventory Alerts" }, { label: "Payment Alerts" }, { label: "Customer Notifications" },
    { label: "System Notifications" }, { label: "Notification Settings" },
  ] },
  { id: "integrations", label: "Integrations", icon: Plug, items: [
    { label: "Payment Gateway" }, { label: "Shipping Integrations" }, { label: "WhatsApp Integration" }, { label: "Email Integration" },
    { label: "SMS Integration" }, { label: "Google Analytics" }, { label: "Webhooks" }, { label: "API Keys" },
  ] },
  { id: "billing", label: "Subscription & Billing", icon: Receipt, items: [
    { label: "Current Plan" }, { label: "Plan Details" }, { label: "Upgrade Plan" }, { label: "Billing History" },
    { label: "Payment Methods" }, { label: "AI Credit Balance" }, { label: "Usage Statistics" }, { label: "Workspace Limits" },
  ] },
  { id: "settings", label: "Settings", icon: Settings, items: [
    { label: "General Settings" }, { label: "Business Information" }, { label: "Currency Settings" }, { label: "Language Settings" },
    { label: "Tax Settings" }, { label: "Shipping Settings" }, { label: "Checkout Settings" }, { label: "Privacy Settings" },
    { label: "Security Settings", to: "/admin/account/security" },
    { label: "Account Settings", to: "/admin/account/profile" },
  ] },
  { id: "help", label: "Help & Support", icon: CircleHelp, items: [
    { label: "Help Center" }, { label: "Documentation" }, { label: "Contact Support" }, { label: "Raise a Ticket" },
  ] },
];

export const dashboardItem = { label: "Dashboard", to: "/admin", icon: LayoutDashboard };

const slugify = (value) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Resolve every item once: real pages keep their `to`, the rest get a stable /admin/m/<group>-<item> path.
export const navGroups = adminNavGroups.map((group) => ({
  ...group,
  items: group.items.map((item) => {
    const slug = `${group.id}-${slugify(item.label)}`;
    return { ...item, slug, to: item.to || `/admin/m/${slug}`, soon: !item.to && !adminModules[slug] };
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
  if (!query && (current.has("status") || current.get("new") === "1")) return false;
  return true;
};
