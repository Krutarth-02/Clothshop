import { InventoryReports, LowStockProducts, OutOfStock, ProductAttributes, ProductCollections, ProductImportExport, ProductVariants, StockAdjustments, StockHistory } from "./catalogModules";
import { Invoices, OrderAnalytics, OrderTimeline, ReadyForDispatch } from "./orderModules";
import { CustomerAddresses, CustomerAnalytics, CustomerDetails, CustomerFeedback, CustomerPurchaseHistory, CustomerSegmentation } from "./customerModules";
import { DeliveryReports, DeliveryRequests, FailedDeliveries, PickupManagement, ShipmentTracking } from "./deliveryModules";
import { CodManagement, FinancialReports, PaymentMethods, RefundManagement } from "./financeModules";
import { CustomerNotifications, ExportReports, InventoryAlerts, NotificationSettings, PaymentAlerts, ProductAnalytics, SystemNotifications } from "./insightModules";
import { CreditTopups, CurrentPlan, PlanDetails, PricingPlans, WorkspaceLimits } from "./pricingModules";
import { BusinessInformation, ContactSupport, Documentation, GeneralSettings, HelpCenter, StoreBranding, StoreOverview, StoreProfile } from "./storeModules";
import { IntegrationsHub } from "./integrationsHub";
import { AssistantSettings } from "./assistantSettingsModule";
import { LanguageSettings } from "./languageModule";
import { CurrencySettings } from "./currencyModule";
import { AIDashboard, AIReviewAnalysis } from "./aiModules";
import { AllStaff, TeamOverview } from "./teamModules";

// slug = `${group id}-${slugified label}` (see adminNav.js). Anything not listed here shows the Coming soon page.
export const adminModules = {
  "integrations-integrations": IntegrationsHub,
  "settings-language-settings": LanguageSettings,
  "settings-currency-settings": CurrencySettings,
  "team-team-overview": TeamOverview,
  "team-all-staff": AllStaff,
  "store-store-overview": StoreOverview,
  "store-store-profile": StoreProfile,
  "store-store-branding": StoreBranding,
  "products-product-attributes": ProductAttributes,
  "products-product-variants": ProductVariants,
  "products-product-collections": ProductCollections,
  "products-product-import-export": ProductImportExport,
  "inventory-low-stock-products": LowStockProducts,
  "inventory-out-of-stock": OutOfStock,
  "inventory-stock-adjustments": StockAdjustments,
  "inventory-stock-history": StockHistory,
  "orders-ready-for-dispatch": ReadyForDispatch,
  "orders-order-timeline": OrderTimeline,
  "customers-customer-segmentation": CustomerSegmentation,
  "customers-customer-details": CustomerDetails,
  "customers-customer-addresses": CustomerAddresses,
  "customers-customer-purchase-history": CustomerPurchaseHistory,
  "support-customer-feedback": CustomerFeedback,
  "delivery-delivery-requests": DeliveryRequests,
  "delivery-pickup-management": PickupManagement,
  "delivery-shipment-tracking": ShipmentTracking,
  "delivery-failed-deliveries": FailedDeliveries,
  "finance-payment-methods": PaymentMethods,
  "finance-cod-management": CodManagement,
  "finance-refund-management": RefundManagement,
  "finance-invoices": Invoices,
  "finance-financial-reports": FinancialReports,
  "analytics-product-analytics": ProductAnalytics,
  "analytics-customer-analytics": CustomerAnalytics,
  "analytics-order-analytics": OrderAnalytics,
  "analytics-inventory-reports": InventoryReports,
  "analytics-delivery-reports": DeliveryReports,
  "analytics-export-reports": ExportReports,
  "notifications-inventory-alerts": InventoryAlerts,
  "notifications-payment-alerts": PaymentAlerts,
  "notifications-customer-notifications": CustomerNotifications,
  "notifications-system-notifications": SystemNotifications,
  "notifications-notification-settings": NotificationSettings,
  "store-business-information": BusinessInformation,
  "settings-general-settings": GeneralSettings,
  "ai-ai-settings": AssistantSettings,
  "ai-ai-dashboard": AIDashboard,
  "ai-ai-review-analysis": AIReviewAnalysis,
  "billing-current-plan": CurrentPlan,
  "billing-plan-details": PlanDetails,
  "billing-upgrade-plan": PricingPlans,
  "billing-ai-credit-balance": CreditTopups,
  "billing-workspace-limits": WorkspaceLimits,
  "help-help-center": HelpCenter,
  "help-documentation": Documentation,
  "help-contact-support": ContactSupport,
};
