import { CreditPlans } from "./pricingModules";
import { PlanSubscribers, RenewalsManager, SubscriptionsManager } from "./subscriptionManager";
import { AdminVerification, AiCreditUsage, CsvExports, IntegrationsApi, PlatformGrowth, PlatformRefunds, PlatformReports, PlatformRevenue, ProductCategories, ReviewModeration, WorkspaceApprovals, WorkspaceStoreDetails } from "./superModules";

// slug = `${group id}-${slugified label}` (see ../superAdminNav.js). Anything not listed shows the Coming soon page.
export const superAdminModules = {
  "admins-verification": AdminVerification,
  "workspaces-store-details": WorkspaceStoreDetails,
  "workspaces-approvals": WorkspaceApprovals,
  "products-categories": ProductCategories,
  "orders-refunds": PlatformRefunds,
  "payments-refunds": PlatformRefunds,
  "revenue-revenue": PlatformRevenue,
  "revenue-growth": PlatformGrowth,
  "revenue-reports": PlatformReports,
  "reviews-moderation": ReviewModeration,
  "exports-platform-reports": PlatformReports,
  "exports-csv-exports": CsvExports,
  "subscriptions-plans": PlanSubscribers,
  "subscriptions-subscriptions": SubscriptionsManager,
  "subscriptions-renewals": RenewalsManager,
  "ai-credits-credit-plans": CreditPlans,
  "ai-credits-usage": AiCreditUsage,
  "system-integrations-and-api-management": IntegrationsApi,
};
