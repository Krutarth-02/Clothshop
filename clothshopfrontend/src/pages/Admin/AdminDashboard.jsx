import { createElement, useEffect, useState } from "react";
import { useFormik } from "formik";
import { ActionIcon, Badge, Button, Drawer, Group, Image, Menu as MantineMenu, Modal, Paper, SimpleGrid, Stack, Table, Text, TextInput, Textarea, ThemeIcon, Title } from "@mantine/core";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { useDispatch } from "react-redux";
import { BarChart3, Truck, RefreshCw, Sparkles, Boxes, Bell, Check, CheckCheck, ChevronDown, CreditCard, CircleDollarSign, LayoutDashboard, LogOut, Menu, Moon, MoreHorizontal, Package, Plus, Search, Settings, ShieldCheck, ShoppingBag, Star, Store, Sun, Tags, Trash2, UserRound, UserRoundSearch, Users, Warehouse } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { formatPrice } from "../../components/product/productOptions";
import { useGetSearchProductsQuery, useGetWorkspaceProductsQuery } from "../../redux/auth/productApi";
import { useGetWorkspaceOrdersQuery, useGetWorkspacePaymentsQuery } from "../../redux/auth/adminApi";
import WorkspaceSwitcher from "./WorkspaceSwitcher";
import UpgradeButton from "./UpgradeButton";
import { findNavItem } from "./adminNav";
import { useT } from "../../i18n/i18n";
import { useDisplayCurrency } from "../../hooks/useDisplayCurrency";
import { setDisplayCurrency } from "../../components/product/productOptions";
import { adminStellar } from "./stellarTheme";
import { pickWorkspace, useActiveWorkspaceId } from "../../hooks/useActiveWorkspace";
import { useCreateWorkspaceMutation, useGetMyWorkspacesQuery } from "../../redux/auth/workspaceApi";
import { useGetProfileQuery, useLogoutMutation } from "../../redux/auth/authApi";
import { useDeleteAllNotificationsMutation, useDeleteNotificationMutation, useGetNotificationsQuery, useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation } from "../../redux/auth/notificationApi";
import { api } from "../../redux/api/api";
import { apiBaseUrl, clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import { handleAdminOrderNotificationUpdate } from "../../redux/auth/admin.dispacher";
import adminDashboardStyles from "./adminDashboardStyles";
import adminTheme from "./adminTheme";
import adminPolish from "./adminPolishStyles";
import TicketDrawer from "./TicketDrawer";
import AdminSection from "./AdminSection";
import AdminSidebarNav, { adminSidebarStyles } from "./AdminSidebarNav";
import portalTheme from "./portalTheme";
import AdminModulePage from "./AdminModulePage";
import FeatureLocked from "./FeatureLocked";
import { lockReason } from "../../utils/plans";
import useBellRing from "../../hooks/useBellRing";
import AdminDeliveryRoutes from "../../routes/AdminDeliveryRoutes";
import AdminAssistantWidget from "../../features/components/AdminAssistantWidget";
import AdminAssistant from "../../features/components/AdminAssistant";
import ActionMenu from "../../components/common/ActionMenu";
import UserAvatar from "../../components/common/UserAvatar";

const adminOverviewStyles = `
.admin-overview-top{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(280px,1fr);gap:14px;margin-bottom:14px}
.admin-overview-bottom{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(220px,.9fr) minmax(210px,.75fr);gap:14px;margin-bottom:14px}
.admin-overview-top,.admin-overview-bottom{width:100%;box-sizing:border-box;align-items:stretch}
.admin-dashboard{width:100%;box-sizing:border-box}.admin-main{width:auto;min-width:0;flex:1 1 auto;box-sizing:border-box}.admin-content{width:100%;box-sizing:border-box}
.admin-overview-card{min-width:0;padding:15px 16px;border:1px solid #ebebeb;border-radius:11px;background:#fff;box-shadow:0 3px 12px #29292904}
.admin-overview-card h2{font-size:13px;font-weight:650;letter-spacing:-.2px}
.admin-overview-svg{display:block;width:100%;height:190px;overflow:visible}
.admin-overview-gridline{stroke:#f0f0f0;stroke-width:1}
.admin-overview-line{fill:none;stroke:#2b2b2b;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.admin-overview-bar{fill:#e0e0e0}.admin-overview-bar.active{fill:#2b2b2b}
.admin-overview-table th{color:#8c8995;font-size:9px;font-weight:600}.admin-overview-table td{font-size:10px;border-color:#f0f0f0}
.admin-overview-status-ring{display:grid;width:112px;height:112px;place-items:center;margin:5px auto 12px;border-radius:50%;background:conic-gradient(#2b2b2b 0 var(--ring-a),#bdbdbd var(--ring-a) var(--ring-b),#67c3a8 var(--ring-b) var(--ring-c),#9f9f9f var(--ring-c) 100%)}
.admin-overview-status-hole{display:grid;width:72px;height:72px;place-content:center;border-radius:50%;background:#fff;text-align:center}
.admin-overview-legend{display:grid;gap:7px}.admin-overview-legend-row{display:flex;align-items:center;justify-content:space-between;gap:7px;color:#777580;font-size:10px}.admin-overview-dot{width:7px;height:7px;border-radius:50%}
.admin-overview-banner{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 16px;border:1px solid #e9e9e9;border-radius:10px;background:#f6f6f6}
.admin-topbar{justify-content:flex-start;gap:22px}.admin-search-container{position:relative;width:min(420px,42vw);margin-left:auto}.admin-search{width:100%;margin-left:0}.admin-search-popover{position:absolute;z-index:30;top:calc(100% + 7px);left:0;width:100%;max-height:min(420px,70vh);overflow-y:auto;padding:5px}.admin-search-group-label{padding:8px 9px 4px;color:#9693a0;font-size:9px;font-weight:700;letter-spacing:.08em}.admin-search-result{display:flex;width:100%;min-height:50px;align-items:center;gap:9px;padding:7px;border:0;border-radius:7px;color:inherit;background:transparent;text-align:left;cursor:pointer}.admin-search-result:hover{background:#f9f9f9}.admin-search-result-copy{display:grid;min-width:0;flex:1;gap:3px}.admin-search-result-copy strong,.admin-search-result-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.admin-search-result-copy strong{font-size:11px;font-weight:600}.admin-search-result-copy small{color:#85838f;font-size:10px}.admin-search-result-type{color:#8c8995;font-size:9px}.admin-search-order-icon{display:grid;width:34px;height:38px;flex:0 0 auto;place-items:center;border-radius:7px;color:#111111;background:#f6f6f6}.admin-top-actions{flex:0 0 auto}
.admin-dashboard{padding:0}.admin-sidebar{inset:0 auto 0 0;border-radius:0}.admin-main{min-height:100vh;border-radius:0}
.admin-dashboard[data-theme="dark"] .admin-topbar-brand,.admin-dashboard[data-theme="dark"] .admin-topbar-page{color:#f2f2f2}.admin-dashboard[data-theme="dark"] .admin-topbar-divider{background:#3b3b3b}
@media(max-width:1250px){.admin-overview-bottom{grid-template-columns:minmax(0,1.25fr) minmax(220px,.9fr)}.admin-overview-status-card{grid-column:1/-1}}
@media(max-width:1000px){.admin-overview-top{grid-template-columns:minmax(0,1fr)}.admin-overview-bottom{grid-template-columns:minmax(0,1fr) minmax(220px,.85fr)}.admin-overview-status-card{grid-column:auto}}
@media(max-width:820px){.admin-overview-top,.admin-overview-bottom{grid-template-columns:1fr}.admin-overview-status-card{grid-column:auto}.admin-topbar{gap:10px}.admin-search-container{width:auto;flex:1;margin-left:0}.admin-search{width:100%;flex:1;margin-left:0}}
@media(max-width:820px){.admin-main{width:100%;margin-left:0}}
.admin-dashboard[data-theme="dark"]{--admin-ink:#f2f2f2;--admin-muted:#b5b5b5;--admin-line:#3b3b3b;background:#121212;color:var(--admin-ink)}
.admin-dashboard[data-theme="dark"] .admin-sidebar,.admin-dashboard[data-theme="dark"] .admin-main{background:#1b1b1b;color:#f2f2f2;border-color:#3b3b3b}
.admin-dashboard[data-theme="dark"] .admin-sidebar{box-shadow:0 8px 26px #0005}
.admin-dashboard[data-theme="dark"] .admin-brand,.admin-dashboard[data-theme="dark"] .admin-nav-link{color:#f1f1f1}
.admin-dashboard[data-theme="dark"] .admin-nav-link:hover{background:#2f2f2f;color:#fff}
.admin-dashboard[data-theme="dark"] .admin-nav-link.active{background:#2d2d2d;color:#f1f1f1}
.admin-dashboard[data-theme="dark"] .admin-overview-card,.admin-dashboard[data-theme="dark"] .admin-overview-status-hole,.admin-dashboard[data-theme="dark"] .admin-panel,.admin-dashboard[data-theme="dark"] .admin-stat-card,.admin-dashboard[data-theme="dark"] .admin-content .mantine-Paper-root{background:#242424!important;color:#f2f2f2;border-color:#3b3b3b}
.admin-dashboard[data-theme="dark"] .admin-overview-banner{background:#272727;border-color:#3f3f3f}
.admin-dashboard[data-theme="dark"] .admin-overview-gridline{stroke:#3b3b3b}
.admin-dashboard[data-theme="dark"] .admin-overview-table td,.admin-dashboard[data-theme="dark"] .admin-overview-table th{border-color:#3b3b3b;color:#f1f1f1}
.admin-dashboard[data-theme="dark"] .mantine-Table-tbody tr:hover{background:#2f2f2f}
`;

const initialValues = { name: "", slug: "", description: "", logo: "" };
const emptyProducts = [];

export default function AdminDashboard({ colorScheme = "light", toggleColorScheme = () => {} }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const t = useT();
  useDisplayCurrency(); // re-render the panel when the store currency changes
  const { section: routeSection } = useParams();
  const isModulePage = Boolean(routeSection && findNavItem(routeSection));
  const activeSection = isModulePage ? "module" : routeSection || (pathname.startsWith("/admin/delivery") ? "delivery" : "dashboard");
  const overviewActive = activeSection === "dashboard" || activeSection === "analytics";
  const dispatch = useDispatch();
  const [opened, { open, close }] = useDisclosure(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [adminSearch, setAdminSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [debouncedAdminSearch] = useDebouncedValue(adminSearch.trim(), 250);
  // Poll so a plan change made by the super admin reaches an open admin session.
  const { currentData, isLoading, isError, refetch } = useGetMyWorkspacesQuery(undefined, { pollingInterval: 45_000 });
  const [createWorkspace, { isLoading: isCreating }] = useCreateWorkspaceMutation();
  const [logout, { isLoading: isSigningOut }] = useLogoutMutation();
  const { currentData: profileResponse } = useGetProfileQuery();
  const admin = profileResponse?.data;
  const notificationsQuery = useGetNotificationsQuery(admin?._id, { skip: !admin?._id, pollingInterval: 60000 });
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const [markAllNotificationsRead, { isLoading: markingAllRead }] = useMarkAllNotificationsReadMutation();
  const [deleteNotification] = useDeleteNotificationMutation();
  const [deleteAllNotifications, { isLoading: deletingAllNotifications }] = useDeleteAllNotificationsMutation();
  const workspaces = currentData?.workspaces || currentData?.data || [];
  const activeWorkspaceId = useActiveWorkspaceId();
  const selectedWorkspace = pickWorkspace(workspaces, activeWorkspaceId);
  const subscription = selectedWorkspace?.subscription;
  const planLock = lockReason(subscription, pathname);
  const { currentData: adminProductSearch, isFetching: adminSearchLoading, isError: adminSearchError } = useGetSearchProductsQuery({ search: debouncedAdminSearch, workspace: selectedWorkspace?._id, page: 1, limit: 8 }, {
    skip: !selectedWorkspace?._id || debouncedAdminSearch.length < 2,
  });
  const { currentData: productsResponse, isLoading: productsLoading, refetch: refetchProducts } =
    useGetWorkspaceProductsQuery({ workspaceId: selectedWorkspace?._id }, { skip: !selectedWorkspace?._id || !overviewActive });
  const { currentData: ordersResponse, isLoading: ordersLoading, refetch: refetchOrders } = useGetWorkspaceOrdersQuery(
    { workspaceId: selectedWorkspace?._id, page: 1, limit: 100 },
    { skip: !selectedWorkspace?._id || !overviewActive },
  );
  const { currentData: adminSearchOrdersResponse } = useGetWorkspaceOrdersQuery(
    { workspaceId: selectedWorkspace?._id, page: 1, limit: 100 },
    { skip: !selectedWorkspace?._id || debouncedAdminSearch.length < 2 },
  );
  const { currentData: paymentsResponse, isLoading: paymentsLoading, refetch: refetchPayments } = useGetWorkspacePaymentsQuery(selectedWorkspace?._id, {
    skip: !selectedWorkspace?._id || !overviewActive,
  });
  const products = productsResponse?.products || emptyProducts;
  const orders = ordersResponse?.data || emptyProducts;
  const payments = paymentsResponse?.data || emptyProducts;
  const collectedRevenue = payments.filter((payment) => ["pending", "processing", "success", "partially_refunded"].includes(payment.paymentStatus)).reduce((sum, payment) => sum + Math.max(0, (Number(payment.amount) || 0) - (Number(payment.refundedAmount) || 0)), 0);
  const customerCount = new Set(orders.map((order) => order.user?._id || order.user?.email).filter(Boolean)).size;
  const notifications = (notificationsQuery.currentData?.data || []).filter((item) => item.type === "order" && (!item.workspace || !selectedWorkspace?._id || String(item.workspace?._id || item.workspace) === String(selectedWorkspace._id)));
  const unreadNotifications = notifications.filter((item) => !item.isRead);
  const ringKey = useBellRing(unreadNotifications.length, notificationsQuery.isSuccess);
  const matchingOrders = debouncedAdminSearch.length >= 2 ? (adminSearchOrdersResponse?.data || emptyProducts).filter((order) => `${order.orderNumber || ""} ${order.user?.fullName || order.shippingAddress?.fullName || ""} ${order.user?.email || ""}`.toLowerCase().includes(debouncedAdminSearch.toLowerCase())).slice(0, 4) : [];
  const matchingProducts = adminProductSearch?.data || [];

  useEffect(() => {
    if (selectedWorkspace?._id && notifications.some((item) => item.type === "order")) {
      handleAdminOrderNotificationUpdate({ dispatch }, selectedWorkspace._id);
    }
  }, [dispatch, notificationsQuery.currentData?.data, selectedWorkspace?._id]);

  // Show every price in the selected store's currency while inside the admin panel.
  const storeCurrency = selectedWorkspace?.currency || "INR";
  useEffect(() => { setDisplayCurrency(storeCurrency); }, [storeCurrency]);
  useEffect(() => () => setDisplayCurrency("INR"), []);

  // A brand-new admin has no workspace yet, so send them through onboarding.
  useEffect(() => {
    if (currentData && !isError && workspaces.length === 0) navigate("/admin/onboarding", { replace: true });
  }, [currentData, isError, workspaces.length, navigate]);

  const form = useFormik({
    initialValues,
    validate: (values) => {
      const errors = {};
      if (!values.name.trim()) errors.name = "Workspace name is required.";
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug.trim().toLowerCase())) errors.slug = "Use lowercase letters, numbers and hyphens.";
      if (values.logo && !/^https?:\/\//i.test(values.logo)) errors.logo = "Enter a valid logo URL.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      if (workspaces.length > 0) {
        actions.setStatus("You can create only one workspace per admin account.");
        return;
      }
      try {
        const result = await createWorkspace({ ...values, slug: values.slug.trim().toLowerCase() }).unwrap();
        actions.resetForm();
        close();
        toast.success("Workspace created.");
        if (result.workspace?._id) navigate("/admin", { replace: true });
      } catch (requestError) {
        actions.setStatus(requestError?.data?.message || "Unable to create the workspace.");
      }
    },
  });
  const signOut = async () => {
    try { await logout().unwrap(); }
    catch (requestError) {
      if (requestError?.status !== 401) {
        toast.error(requestError?.data?.message || "Unable to sign out.");
        return;
      }
    }
    clearSessionHints();
    dispatch(api.util.resetApiState());
    navigate("/admin/login", { replace: true });
  };
  const [refreshing, setRefreshing] = useState(false);
  const refreshDashboard = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const jobs = [refetch(), notificationsQuery.refetch?.()];
    if (selectedWorkspace?._id) jobs.push(refetchProducts(), refetchOrders(), refetchPayments());
    const results = await Promise.allSettled(jobs.filter(Boolean));
    setRefreshing(false);
    if (results.some((result) => result.status === "rejected")) toast.error("Some data could not be refreshed.");
    else toast.success("Dashboard refreshed.");
  };
  const orderValue = orders.filter((order) => order.orderStatus !== "cancelled").reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0);
  const averageOrder = orders.length ? orderValue / Math.max(1, orders.filter((order) => order.orderStatus !== "cancelled").length) : 0;
  const analyticsView = isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <>
    <div className="admin-heading-row"><div><Title order={1} className="admin-heading">Analytics</Title><Text c="dimmed" size="sm">Detailed insights about {selectedWorkspace?.name || "your store"}.</Text></div></div>
    <SimpleGrid cols={{ base: 1, xs: 2, xl: 4 }} spacing="md" className="admin-stat-grid">
      <StatCard label={t("Total revenue")} value={paymentsLoading ? "—" : formatPrice(collectedRevenue)} note="Workspace order payments" tone="peach" icon={CircleDollarSign} />
      <StatCard label={t("Total orders")} value={ordersLoading ? "—" : (ordersResponse?.pagination?.total ?? orders.length).toLocaleString()} note="Orders in your workspace" tone="sage" icon={ShoppingBag} />
      <StatCard label={t("Avg order value")} value={ordersLoading ? "—" : formatPrice(averageOrder)} note="Excludes cancelled orders" tone="blue" icon={CreditCard} />
      <StatCard label={t("Total customers")} value={ordersLoading ? "—" : customerCount.toLocaleString()} note="From recent orders" tone="rose" icon={UserRoundSearch} />
    </SimpleGrid>
    <div className="admin-overview-top"><RevenueOverview orders={orders} loading={ordersLoading} /><AnalyticsOverview orders={orders} loading={ordersLoading} /></div>
    <div className="admin-overview-bottom" style={{ gridTemplateColumns: "minmax(0,1.4fr) minmax(240px,1fr)" }}><TopProductsOverview orders={orders} products={products} loading={ordersLoading || productsLoading} onViewAll={() => navigate("/admin/products")} /><OrderStatusOverview orders={orders} total={ordersResponse?.pagination?.total ?? orders.length} /></div>
  </>;
  const notificationsView = <>
    <div className="admin-heading-row"><div><Title order={1} className="admin-heading">Notifications</Title><Text c="dimmed" size="sm">Order activity for {selectedWorkspace?.name || "your store"}.</Text></div>
      <Group gap="xs"><Button variant="light" color="dark" size="xs" leftSection={<CheckCheck size={15} />} loading={markingAllRead} disabled={!unreadNotifications.length} onClick={() => markAllNotificationsRead().unwrap().catch((error) => toast.error(error?.data?.message || "Unable to update notifications."))}>Mark all read</Button><Button variant="subtle" color="red" size="xs" leftSection={<Trash2 size={15} />} loading={deletingAllNotifications} disabled={!notifications.length} onClick={() => deleteAllNotifications().unwrap().catch((error) => toast.error(error?.data?.message || "Unable to clear notifications."))}>Clear all</Button></Group></div>
    {notificationsQuery.isLoading ? <LoadingState label="Loading notifications" /> : notificationsQuery.isError ? <ErrorAlert title="Notifications could not load" onRetry={notificationsQuery.refetch} /> : notifications.length ? <Paper withBorder radius="md" className="kk-notice-list">{notifications.map((item) => <div key={item._id} className={`kk-notice${item.isRead ? "" : " unread"}`}>
      <span className="kk-notice-icon"><Package size={18} /></span>
      <button type="button" className="kk-notice-body" onClick={async () => { if (!item.isRead) { try { await markNotificationRead(item._id).unwrap(); } catch (error) { toast.error(error?.data?.message || "Unable to update notification."); } } navigate("/admin/orders"); }}><strong>{item.title}</strong><span>{item.message}</span><small>{formatDateTime(item.createdAt)}</small></button>
      {!item.isRead && <Badge size="xs" color="violet">New</Badge>}
      <ActionIcon variant="subtle" color="red" aria-label={`Remove ${item.title}`} onClick={() => deleteNotification(item._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to remove notification."))}><Trash2 size={16} /></ActionIcon>
    </div>)}</Paper> : <div className="admin-empty"><Bell size={24} /><Text fw={600}>No order notifications</Text><Text size="sm" c="dimmed">New customer orders will show here.</Text></div>}
  </>;

  return (
    <div className="admin-dashboard" data-theme={colorScheme}>
      <style>{adminDashboardStyles + adminOverviewStyles + adminTheme + adminSidebarStyles + portalTheme + adminPolish + adminStellar}</style>
      <aside className={`admin-sidebar nv${sidebarOpen ? " is-open" : ""}`}>
        <Link to="/admin" className="admin-brand" style={{ paddingBottom: 16 }}><span className="admin-brand-mark"><Boxes size={19} /></span><span className="admin-brand-copy"><strong>HiFashionHub</strong><small>Admin Panel</small></span></Link>
        <WorkspaceSwitcher workspaces={workspaces} active={selectedWorkspace} email={admin?.email} canCreate={Boolean(currentData?.canCreate)} limit={currentData?.workspaceLimit || 1} onNavigate={() => setSidebarOpen(false)} />
        <AdminSidebarNav subscription={subscription} onNavigate={() => setSidebarOpen(false)} onSignOut={signOut} signingOut={isSigningOut} />
        <div className="admin-sidebar-foot">Store workspace · {selectedWorkspace?.name || "Overview"}</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <Button className="admin-mobile-menu" variant="subtle" color="dark" onClick={() => setSidebarOpen((value) => !value)} aria-label="Toggle admin menu"><Menu size={20} /></Button>
          <div className="admin-search-container">
            <label className="admin-search"><Search size={17} /><input aria-label="Search stock, orders, and products" placeholder={t("Search stock, orders, products")} value={adminSearch} onChange={(event) => setAdminSearch(event.currentTarget.value)} onFocus={() => setSearchFocused(true)} onKeyDown={(event) => { if (event.key === "Escape") setSearchFocused(false); if (event.key === "Enter" && adminSearch.trim()) { setSearchFocused(false); const destination = matchingOrders.length ? "orders" : "products"; navigate(`/admin/${destination}?search=${encodeURIComponent(adminSearch.trim())}`); } }} /><span className="admin-search-hint" aria-hidden="true">Ctrl K</span><button type="button" aria-label="Clear search" onClick={() => { setAdminSearch(""); setSearchFocused(true); }} style={{ border: 0, padding: 2, background: "transparent", color: "inherit", cursor: "pointer", visibility: adminSearch ? "visible" : "hidden" }}>×</button></label>
            {searchFocused && adminSearch.trim().length >= 2 && <Paper className="admin-search-popover" withBorder radius="md" shadow="md">
              {adminSearchLoading && <Text size="xs" c="dimmed" p="sm">Searching workspace products…</Text>}
              {adminSearchError && <Text size="xs" c="red" p="sm">Product search is temporarily unavailable.</Text>}
              {!adminSearchLoading && !adminSearchError && matchingProducts.length > 0 && <><Text className="admin-search-group-label">PRODUCTS · ELASTICSEARCH</Text>{matchingProducts.map((product) => {
                const imageValue = product.image || product.images?.[0] || "";
                const imageUrl = imageValue && !/^(https?:|data:|blob:)/i.test(imageValue) ? `${apiBaseUrl.replace(/\/api\/?$/, "")}${imageValue.startsWith("/") ? "" : "/"}${imageValue}` : imageValue;
                return <button key={product._id} type="button" className="admin-search-result" onClick={() => { setSearchFocused(false); navigate(`/admin/products?search=${encodeURIComponent(adminSearch.trim())}`); }}><Image src={imageUrl || null} alt="" w={34} h={38} radius="sm" fit="cover" /><span className="admin-search-result-copy"><strong>{product.name}</strong><small>{formatPrice(product.price)} · {Number(product.stock) || 0} in stock</small></span><span className="admin-search-result-type">Product</span></button>;
              })}</>}
              {matchingOrders.length > 0 && <><Text className="admin-search-group-label">ORDERS</Text>{matchingOrders.map((order) => <button key={order._id} type="button" className="admin-search-result" onClick={() => { setSearchFocused(false); navigate(`/admin/orders?search=${encodeURIComponent(order.orderNumber || debouncedAdminSearch)}`); }}><span className="admin-search-order-icon"><Package size={16} /></span><span className="admin-search-result-copy"><strong>{order.orderNumber}</strong><small>{order.user?.fullName || order.shippingAddress?.fullName || "Customer"} · {formatPrice(order.totalAmount)}</small></span><span className="admin-search-result-type">Order</span></button>)}</>}
              {!adminSearchLoading && !adminSearchError && !matchingProducts.length && !matchingOrders.length && <Text size="xs" c="dimmed" p="sm">No products or recent orders match “{debouncedAdminSearch}”.</Text>}
            </Paper>}
          </div>
          <Group gap={10} className="admin-top-actions"><UpgradeButton subscription={subscription} /><TicketDrawer storeName={selectedWorkspace?.name} /><ActionIcon variant="default" aria-label={`Switch to ${colorScheme === "dark" ? "light" : "dark"} theme`} onClick={toggleColorScheme}>{colorScheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</ActionIcon><Button variant="subtle" color="gray" aria-label={`Notifications${unreadNotifications.length ? `, ${unreadNotifications.length} unread` : ""}`} onClick={() => setNotificationsOpen(true)} leftSection={<Bell size={17} />}>{unreadNotifications.length > 0 && <Badge key={`badge-${ringKey}`} className={ringKey ? "badge-blink" : undefined} size="xs" color="violet" circle>{unreadNotifications.length}</Badge>}</Button><ActionMenu label={admin?.fullName || "Administrator account"} radius="md" items={[
            { label: t("Account settings"), icon: <Settings size={16} />, to: "/admin/account/profile" },
            { label: t("Personal information"), icon: <UserRound size={16} />, to: "/admin/account/profile" },
            { label: t("Sign-in & security"), icon: <ShieldCheck size={16} />, to: "/admin/account/security" },
            { label: t("Workspace settings"), icon: <Store size={16} />, to: "/admin/account/workspaces" },
          { label: t("Sign out"), icon: <LogOut size={16} />, action: signOut, disabled: isSigningOut, danger: true },
          ]} target={<Button className="admin-account-trigger" variant="subtle" color="gray" aria-label="Open admin account menu" rightSection={<ChevronDown size={14} />}><UserAvatar user={admin} size={32} radius="xl" color="gray" variant="light" /><span className="admin-account-name">{t("My account")}</span></Button>} /></Group>
        </header>

        <div className="admin-content">
          <PlanBanner subscription={subscription} />
          {activeSection === "dashboard" && <div className="admin-heading-row">
            <div><Text className="admin-eyebrow">{t("STORE ADMINISTRATION")}</Text><Title order={1} className="admin-heading">{t("Dashboard")}</Title><Text c="dimmed" size="sm">Welcome back, {admin?.fullName?.split(" ")[0] || "Admin"}! 👋 Here’s what’s happening with {selectedWorkspace?.name || "your store"} today.</Text></div>
            <Group gap="sm">{workspaces.length === 0 && <Button color="dark" leftSection={<Plus size={16} />} onClick={open}>{t("Create workspace")}</Button>}<Button variant="default" className="kk-refresh-btn" leftSection={<RefreshCw size={16} className={refreshing ? "kk-spin" : ""} />} onClick={refreshDashboard} disabled={refreshing} aria-label="Refresh dashboard data">{refreshing ? t("Refreshing…") : t("Refresh")}</Button></Group>
          </div>}

          {planLock && subscription ? <FeatureLocked reason={planLock} subscription={subscription} /> : activeSection === "module" ? (isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <AdminModulePage slug={pathname.split("/").pop()} workspace={selectedWorkspace} />) : activeSection === "delivery" ? <AdminDeliveryRoutes /> : activeSection === "analytics" ? analyticsView : activeSection === "notifications" ? notificationsView : activeSection === "assistant" ? (isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : selectedWorkspace ? <AdminAssistant key={selectedWorkspace._id} workspace={selectedWorkspace} /> : <div className="admin-empty"><Text fw={600}>Create a workspace first</Text><Text size="sm" c="dimmed">The assistant needs a store to analyse.</Text></div>) : activeSection !== "dashboard" ? isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <AdminSection section={activeSection} workspace={selectedWorkspace} workspaces={workspaces} /> : isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <>
            <SimpleGrid cols={{ base: 1, xs: 2, xl: 4 }} spacing="md" className="admin-stat-grid">
              <StatCard label={t("Total sales")} value={paymentsLoading ? "—" : formatPrice(collectedRevenue)} note="Workspace order payments" tone="peach" icon={CircleDollarSign} />
              <StatCard label={t("Total orders")} value={ordersLoading ? "—" : (ordersResponse?.pagination?.total ?? orders.length).toLocaleString()} note="Orders in your workspace" tone="sage" icon={ShoppingBag} />
              <StatCard label={t("Total customers")} value={ordersLoading ? "—" : customerCount.toLocaleString()} note="From recent orders" tone="blue" icon={UserRoundSearch} />
              <StatCard label={t("Total products")} value={productsLoading ? "—" : (productsResponse?.pagination?.total ?? products.length).toLocaleString()} note="Active in your catalogue" tone="rose" icon={ShoppingBag} />
            </SimpleGrid>

            <div className="admin-overview-top">
              <RevenueOverview orders={orders} loading={ordersLoading} />
              <AnalyticsOverview orders={orders} loading={ordersLoading} />
            </div>
            <div className="admin-overview-bottom">
              <RecentOrdersOverview orders={orders.slice(0, 5)} loading={ordersLoading} onViewAll={() => navigate("/admin/orders")} />
              <TopProductsOverview orders={orders} products={products} loading={ordersLoading || productsLoading} onViewAll={() => navigate("/admin/products")} />
              <OrderStatusOverview orders={orders} total={ordersResponse?.pagination?.total ?? orders.length} />
            </div>
            <div className="admin-overview-banner"><Group gap="sm"><ThemeIcon size={34} radius="md" color="violet" variant="light"><Star size={18} /></ThemeIcon><div><Text size="sm" fw={600}>Your workspace is up to date</Text><Text size="xs" c="dimmed">Inventory and order activity refresh from your workspace data.</Text></div></Group><Button variant="subtle" color="violet" size="xs" onClick={() => navigate("/admin/orders")}>View orders</Button></div>          </>}
        </div>
      </main>

      {activeSection !== "assistant" && <AdminAssistantWidget workspace={selectedWorkspace} />}
      <Drawer opened={notificationsOpen} onClose={() => setNotificationsOpen(false)} position="right" title={<Group justify="space-between" wrap="nowrap" style={{ width: "100%" }}><Text fw={600}>Order notifications</Text><MantineMenu position="bottom-end" withinPortal><MantineMenu.Target><ActionIcon variant="subtle" color="gray" aria-label="Notification actions"><MoreHorizontal size={19} /></ActionIcon></MantineMenu.Target><MantineMenu.Dropdown><MantineMenu.Item leftSection={<CheckCheck size={15} />} disabled={!unreadNotifications.length || markingAllRead} onClick={() => markAllNotificationsRead().unwrap().then(() => toast.success("All notifications marked as read.")).catch((error) => toast.error(error?.data?.message || "Unable to update notifications."))}>Mark all as read</MantineMenu.Item><MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} disabled={!notifications.length || deletingAllNotifications} onClick={() => deleteAllNotifications().unwrap().then(() => toast.success("All notifications removed.")).catch((error) => toast.error(error?.data?.message || "Unable to remove notifications."))}>Remove all</MantineMenu.Item></MantineMenu.Dropdown></MantineMenu></Group>} size="sm">
        <Stack gap="sm">
          <Text size="sm" c="dimmed">New customer orders for your workspace</Text>
          {notificationsQuery.isLoading ? <LoadingState label="Loading notifications" /> : notificationsQuery.isError ? <ErrorAlert title="Notifications could not load" onRetry={notificationsQuery.refetch} /> : notifications.length ? notifications.map((item) => <Paper key={item._id} withBorder radius="md" p="sm" style={{ background: item.isRead ? undefined : "#f6f6f6", boxShadow: "0 5px 14px rgba(32, 28, 45, 0.07)" }}><Group justify="space-between" align="flex-start" wrap="nowrap"><div style={{ minWidth: 0, cursor: "pointer" }} onClick={async () => { if (!item.isRead) { try { await markNotificationRead(item._id).unwrap(); } catch (error) { toast.error(error?.data?.message || "Unable to update notification."); } } setNotificationsOpen(false); navigate("/admin/orders"); }}><Group gap="xs"><Bell size={15} color="#111111" /><Text size="sm" fw={600}>{item.title}</Text>{!item.isRead && <Badge size="xs" color="violet">New</Badge>}</Group><Text size="xs" c="dimmed" mt={5}>{item.message}</Text><Text size="xs" c="dimmed" mt={5}>{formatDateTime(item.createdAt)}</Text></div><MantineMenu position="bottom-end" withinPortal><MantineMenu.Target><ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${item.title}`}><MoreHorizontal size={17} /></ActionIcon></MantineMenu.Target><MantineMenu.Dropdown><MantineMenu.Item leftSection={<Check size={15} />} disabled={item.isRead} onClick={() => markNotificationRead(item._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to update notification."))}>Mark as read</MantineMenu.Item><MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} onClick={() => deleteNotification(item._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to remove notification."))}>Remove</MantineMenu.Item></MantineMenu.Dropdown></MantineMenu></Group></Paper>) : <div className="admin-empty"><Bell size={24} /><Text fw={600}>No order notifications</Text><Text size="sm" c="dimmed">New customer orders will show here.</Text></div>}
        </Stack>
      </Drawer>

      <Modal opened={opened} onClose={() => { close(); form.resetForm(); }} title="Create a workspace" centered radius="lg">
        <form onSubmit={form.handleSubmit}><Stack>
          <Text size="sm" c="dimmed">Create a workspace to organize products for your store.</Text>
          <TextInput label="Workspace name" required maxLength={100} {...form.getFieldProps("name")} error={form.touched.name && form.errors.name} />
          <TextInput label="Workspace address" description="Use lowercase letters, numbers and hyphens." required maxLength={80} {...form.getFieldProps("slug")} error={form.touched.slug && form.errors.slug} />
          <Textarea label="Description" maxLength={500} autosize minRows={2} {...form.getFieldProps("description")} />
          <TextInput label="Logo URL" type="url" {...form.getFieldProps("logo")} error={form.touched.logo && form.errors.logo} />
          {form.status && <ErrorAlert message={form.status} />}
          <Button type="submit" color="dark" loading={isCreating || form.isSubmitting}>Create workspace</Button>
        </Stack></form>
      </Modal>
    </div>
  );
}

// Heads-up strip: plan expiring soon, or already expired.
function PlanBanner({ subscription }) {
  if (!subscription || subscription.legacy) return null;
  const expired = subscription.status === "expired";
  const soon = !expired && subscription.daysLeft !== null && subscription.daysLeft <= 7;
  if (!expired && !soon) return null;
  const date = subscription.expiresAt ? new Date(subscription.expiresAt).toLocaleDateString("en-IN") : "";
  const text = expired
    ? subscription.locked ? `Your ${subscription.planName} plan expired on ${date}. Your store is locked until you renew.` : `Your ${subscription.planName} plan expired on ${date}. You're now on Free features.`
    : `Your ${subscription.planName} plan expires in ${subscription.daysLeft} day${subscription.daysLeft === 1 ? "" : "s"} (${date}).`;
  return <Paper withBorder radius="md" p="sm" mb="md" role="status" style={{ borderColor: expired ? "#f87171" : "#fbbf24", background: expired ? "#fef2f2" : "#fffbeb" }}>
    <Group justify="space-between" gap="sm" wrap="wrap"><Text size="sm" fw={500} c={expired ? "red.8" : "yellow.9"}>{text}</Text><Button component={Link} to="/admin/billing-upgrade-plan" size="xs" color={expired ? "red" : "yellow"} variant="light">{expired ? "Renew plan" : "View plans"}</Button></Group>
  </Paper>;
}

function StatCard({ label, value, note, tone, icon }) {
  return <Paper className={`admin-stat-card tone-${tone}`} withBorder>
    <span className="admin-stat-icon">{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>
    <div className="admin-stat-copy"><div className="admin-stat-label">{label}</div><div className="admin-stat-figure">{value}</div><div className="admin-stat-sub">{note}</div></div>
  </Paper>;
}

function getMonthSeries(orders, monthCount = 6) {
  const now = new Date();
  const months = Array.from({ length: monthCount }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth() - monthCount + 1 + offset, 1);
    return { key: `${date.getFullYear()}-${date.getMonth()}`, label: date.toLocaleDateString("en-IN", { month: "short" }), date, revenue: 0, orders: 0 };
  });
  const byMonth = new Map(months.map((month) => [month.key, month]));
  orders.forEach((order) => {
    const date = new Date(order.createdAt);
    const bucket = byMonth.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (!bucket || order.orderStatus === "cancelled") return;
    bucket.orders += 1;
    bucket.revenue += Number(order.totalAmount) || 0;
  });
  return months;
}

function RevenueOverview({ orders, loading }) {
  const months = getMonthSeries(orders);
  const maximum = Math.max(1, ...months.map((month) => month.revenue));
  const points = months.map((month, index) => `${40 + index * 72},${160 - (month.revenue / maximum) * 112}`).join(" ");
  const totalRevenue = months.reduce((sum, month) => sum + month.revenue, 0);
  return <Paper className="admin-overview-card"><Group justify="space-between" mb="xs"><div><Title order={2}>Revenue overview</Title><Text size="xs" c="dimmed">Monthly order value from the latest 100 orders</Text></div><Badge variant="light" color="violet">Last 6 months</Badge></Group>
    {loading ? <LoadingState label="Loading revenue overview" /> : <><Group gap="md" mb={5}><Group gap={6}><span className="admin-overview-dot" style={{ background: "#2b2b2b" }} /><Text size="xs" c="dimmed">Order revenue</Text></Group><Text size="sm" fw={650}>{formatPrice(totalRevenue)}</Text></Group><svg className="admin-overview-svg" viewBox="0 0 440 202" preserveAspectRatio="none" role="img" aria-label="Monthly order revenue line chart">{[35, 75, 115, 155].map((y) => <line key={y} x1="30" x2="430" y1={y} y2={y} className="admin-overview-gridline" />)}{totalRevenue > 0 ? <polyline points={points} className="admin-overview-line" /> : <text x="220" y="105" textAnchor="middle" fill="#92909b" fontSize="11">No order revenue in the last 6 months</text>}{months.map((month, index) => <text key={month.key} x={40 + index * 72} y="188" textAnchor="middle" fill="#92909b" fontSize="10">{month.label}</text>)}</svg></>}
  </Paper>;
}

function AnalyticsOverview({ orders, loading }) {
  const months = getMonthSeries(orders);
  const maximum = Math.max(1, ...months.map((month) => month.orders));
  const recentSixOrders = months.reduce((sum, month) => sum + month.orders, 0);
  return <Paper className="admin-overview-card"><Group justify="space-between" mb="md"><div><Title order={2}>Analytics</Title><Text size="xs" c="dimmed">Orders by month</Text></div><Badge variant="light" color="gray">6 months</Badge></Group>
    {loading ? <LoadingState label="Loading analytics" /> : <><Group justify="space-between" mb="sm"><div><Text size="xs" c="dimmed">Orders in period</Text><Text fw={650} size="lg">{recentSixOrders.toLocaleString()}</Text></div><Text size="xs" c="teal">Workspace activity</Text></Group><svg className="admin-overview-svg" viewBox="0 0 360 190" preserveAspectRatio="none" role="img" aria-label="Orders by month bar chart">{[40, 80, 120, 160].map((y) => <line key={y} x1="22" x2="350" y1={y} y2={y} className="admin-overview-gridline" />)}{recentSixOrders ? months.map((month, index) => { const height = Math.max(5, (month.orders / maximum) * 105); return <g key={month.key}><rect className={`admin-overview-bar${index === months.length - 1 ? " active" : ""}`} x={37 + index * 52} y={160 - height} width="26" height={height} rx="5" /><text x={50 + index * 52} y="180" textAnchor="middle" fill="#92909b" fontSize="10">{month.label}</text></g>; }) : <text x="180" y="105" textAnchor="middle" fill="#92909b" fontSize="11">No orders in the last 6 months</text>}{recentSixOrders === 0 && months.map((month, index) => <text key={month.key} x={50 + index * 52} y="180" textAnchor="middle" fill="#92909b" fontSize="10">{month.label}</text>)}</svg></>}
  </Paper>;
}

function RecentOrdersOverview({ orders, loading, onViewAll }) {
  return <Paper className="admin-overview-card"><Group justify="space-between" mb="sm"><div><Title order={2}>Recent transactions</Title><Text size="xs" c="dimmed">Latest customer orders</Text></div><Button size="compact-xs" variant="subtle" color="violet" onClick={onViewAll}>View all</Button></Group>
    {loading ? <LoadingState label="Loading recent orders" /> : !orders.length ? <div className="admin-empty compact"><Text size="sm" c="dimmed">Customer orders will appear here.</Text></div> : <Table.ScrollContainer minWidth={490}><Table className="admin-overview-table" verticalSpacing="xs"><Table.Thead><Table.Tr><Table.Th>Customer</Table.Th><Table.Th>Order</Table.Th><Table.Th>Status</Table.Th><Table.Th>Amount</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{orders.map((order) => <Table.Tr key={order._id}><Table.Td><Text size="xs" fw={550}>{order.user?.fullName || order.shippingAddress?.fullName || "Customer"}</Text></Table.Td><Table.Td><Text size="xs">{order.orderNumber}</Text></Table.Td><Table.Td><Badge size="xs" variant="light" color={order.orderStatus === "cancelled" ? "red" : order.orderStatus === "delivered" ? "teal" : "yellow"}>{order.orderStatus}</Badge></Table.Td><Table.Td><Text size="xs" fw={550}>{formatPrice(order.totalAmount)}</Text></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>}
  </Paper>;
}

function TopProductsOverview({ orders, products, loading, onViewAll }) {
  const sold = new Map();
  orders.forEach((order) => (order.items || []).forEach((item) => {
    const key = String(item.product || item.productName);
    const current = sold.get(key) || { name: item.productName || "Product", image: item.productImage || "", units: 0, revenue: 0 };
    current.units += Number(item.quantity) || 0;
    current.revenue += Number(item.subtotal) || 0;
    sold.set(key, current);
  }));
  const topProducts = [...sold.values()].sort((a, b) => b.units - a.units).slice(0, 4);
  const entries = topProducts.length ? topProducts : products.slice(0, 4).map((product) => ({ name: product.name, image: product.image || product.images?.[0] || "", units: 0, revenue: 0 }));
  return <Paper className="admin-overview-card"><Group justify="space-between" mb="sm"><div><Title order={2}>Top products</Title><Text size="xs" c="dimmed">{topProducts.length ? "Units sold" : "Your catalogue"}</Text></div><Button size="compact-xs" variant="subtle" color="violet" onClick={onViewAll}>View all</Button></Group>
    {loading ? <LoadingState label="Loading top products" /> : entries.length ? <Stack gap="sm">{entries.map((product) => <Group key={product.name} wrap="nowrap" gap="xs"><Image src={product.image || null} alt="" w={36} h={40} radius="sm" fit="cover" fallbackSrc="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='40'%3E%3Crect width='100%25' height='100%25' fill='%23f2edff'/%3E%3C/svg%3E" /><div style={{ minWidth: 0, flex: 1 }}><Text size="xs" fw={550} lineClamp={1}>{product.name}</Text><Text size="10px" c="dimmed">{product.units ? `${product.units.toLocaleString()} sold` : "No sales yet"}</Text></div><Text size="10px" c="teal" fw={600}>{product.units ? formatPrice(product.revenue) : "—"}</Text></Group>)}</Stack> : <div className="admin-empty compact"><Text size="sm" c="dimmed">Add products to your workspace.</Text></div>}
  </Paper>;
}

function OrderStatusOverview({ orders, total }) {
  const states = [
    { key: "active", label: "In progress", color: "#2b2b2b", count: orders.filter((order) => ["pending", "confirmed", "processing"].includes(order.orderStatus)).length },
    { key: "shipped", label: "Shipped", color: "#bdbdbd", count: orders.filter((order) => order.orderStatus === "shipped").length },
    { key: "delivered", label: "Delivered", color: "#67c3a8", count: orders.filter((order) => order.orderStatus === "delivered").length },
    { key: "cancelled", label: "Cancelled", color: "#9f9f9f", count: orders.filter((order) => order.orderStatus === "cancelled").length },
  ];
  const values = states.map((state) => total ? state.count / Math.max(orders.length, 1) * 100 : 0);
  const ring = { "--ring-a": `${values[0]}%`, "--ring-b": `${values[0] + values[1]}%`, "--ring-c": `${values[0] + values[1] + values[2]}%` };
  return <Paper className="admin-overview-card admin-overview-status-card"><Group justify="space-between"><div><Title order={2}>Order status</Title><Text size="xs" c="dimmed">Latest {orders.length} orders</Text></div><Badge variant="light" color="violet">{total.toLocaleString()} total</Badge></Group><div className="admin-overview-status-ring" style={ring}><div className="admin-overview-status-hole"><Text size="sm" fw={650}>{orders.length}</Text><Text size="10px" c="dimmed">orders</Text></div></div><div className="admin-overview-legend">{states.map((state) => <div className="admin-overview-legend-row" key={state.key}><Group gap={7}><span className="admin-overview-dot" style={{ background: state.color }} />{state.label}</Group><span>{state.count}</span></div>)}</div></Paper>;
}

function formatDateTime(value) { return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""; }
