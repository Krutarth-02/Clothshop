import {
  Activity, BarChart3, Bell, Bot, Database, FileText, Gift, HardDrive, KeyRound, LayoutDashboard, LifeBuoy,
  Megaphone, MessageSquareWarning, Package, Plug, Receipt, ScrollText, Settings, ShieldCheck, ShoppingBag, Sparkles, Store,
  Truck, UserCog, UserRound, Users, Cpu, FileBarChart, CreditCard,
} from "lucide-react";
import { superAdminModules } from "./modules/superAdminModules";

// Super admin sidebar. An item with `to` opens a page that exists today; an item without `to`
// opens /superadmin/m/<slug>: a working module when registered in modules/superAdminModules.jsx, otherwise "Coming soon" (never invented data).
const mainGroups = [
  { id: "users", label: "User Management", icon: Users, items: [{ label: "All Users", to: "/superadmin/accounts" }, { label: "Customers", to: "/superadmin/accounts" }, { label: "User Activity" }] },
  { id: "admins", label: "Admin Management", icon: UserCog, items: [{ label: "All Admins", to: "/superadmin/accounts" }, { label: "Verification" }, { label: "Permissions" }] },
  { id: "workspaces", label: "Workspace Management", icon: Store, items: [{ label: "All Workspaces", to: "/superadmin/workspaces" }, { label: "Store Details" }, { label: "Approvals" }] },
  { id: "products", label: "Product Management", icon: Package, items: [{ label: "All Products", to: "/superadmin/products" }, { label: "Categories" }, { label: "Brands" }] },
  { id: "orders", label: "Order Management", icon: ShoppingBag, items: [{ label: "All Orders", to: "/superadmin/orders" }, { label: "Returns" }, { label: "Refunds" }] },
  { id: "delivery", label: "Delivery Management", icon: Truck, items: [{ label: "Delivery Partners" }, { label: "Staff" }, { label: "Shipments" }] },
  { id: "subscriptions", label: "Subscription Management", icon: Receipt, items: [{ label: "Plans" }, { label: "Subscriptions" }, { label: "Renewals" }] },
  { id: "ai-credits", label: "AI Credit Management", icon: Sparkles, items: [{ label: "Credit Plans" }, { label: "Usage" }, { label: "Transactions" }] },
  { id: "payments", label: "Payment & Transactions", icon: CreditCard, items: [{ label: "Payments", to: "/superadmin/payments" }, { label: "Payouts" }, { label: "Refunds" }] },
  { id: "revenue", label: "Revenue & Analytics", icon: BarChart3, items: [{ label: "Revenue" }, { label: "Growth" }, { label: "Reports" }] },
  { id: "coupons", label: "Coupons & Promotions", icon: Gift, items: [{ label: "Global Coupons" }, { label: "Campaigns" }] },
  { id: "support", label: "Support Management", icon: LifeBuoy, items: [{ label: "Tickets" }, { label: "Complaints" }, { label: "Disputes" }] },
  { id: "notifications", label: "Notification Management", icon: Bell, items: [{ label: "Announcements" }, { label: "Push" }, { label: "Email" }] },
  { id: "ai", label: "AI Management", icon: Bot, items: [{ label: "AI Models" }, { label: "Features" }, { label: "Monitoring" }] },
  { id: "reviews", label: "Reviews & Moderation", icon: MessageSquareWarning, items: [{ label: "Reviews", to: "/superadmin/reviews" }, { label: "Reports" }, { label: "Moderation" }] },
  { id: "marketing", label: "Marketing Management", icon: Megaphone, items: [{ label: "Campaigns" }, { label: "Banners" }, { label: "SEO" }] },
  { id: "cms", label: "CMS Management", icon: FileText, items: [{ label: "Pages" }, { label: "FAQs" }, { label: "Policies" }] },
  { id: "exports", label: "Reports & Exports", icon: FileBarChart, items: [{ label: "Platform Reports" }, { label: "CSV Exports" }] },
];

const systemItems = [
  { label: "Platform Settings", icon: Settings },
  { label: "Roles & Permissions", icon: ShieldCheck },
  { label: "Security & Audit Logs", icon: ScrollText },
  { label: "Integrations & API Management", icon: Plug },
  { label: "Database & System Health", icon: Database, to: "/superadmin/system" },
  { label: "Background Jobs & Workers", icon: Cpu },
  { label: "Monitoring & Error Logs", icon: Activity },
  { label: "Backup & Recovery", icon: HardDrive },
];

const accountItems = [
  { label: "My Profile", icon: UserRound, to: "/superadmin/account/profile" },
  { label: "Change Password", icon: KeyRound, to: "/superadmin/account/security" },
];

const slugify = (value) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const resolve = (item, scope) => {
  const slug = `${scope}-${slugify(item.label)}`;
  return { ...item, slug, to: item.to || `/superadmin/m/${slug}`, soon: !item.to && !superAdminModules[slug] };
};

export const dashboardItem = { label: "Dashboard", icon: LayoutDashboard, to: "/superadmin", slug: "dashboard" };
export const superNavGroups = mainGroups.map((group) => ({ ...group, items: group.items.map((item) => resolve(item, group.id)) }));
export const superSystemItems = systemItems.map((item) => resolve(item, "system"));
export const superAccountItems = accountItems.map((item) => resolve(item, "account"));

export const findNavItem = (slug) => {
  for (const group of superNavGroups) {
    const item = group.items.find((entry) => entry.slug === slug);
    if (item) return { scope: group.label, item };
  }
  const system = superSystemItems.find((entry) => entry.slug === slug);
  return system ? { scope: "System Management", item: system } : null;
};

