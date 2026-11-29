import { createElement, useEffect, useState } from "react";
import { useFormik } from "formik";
import { ActionIcon, Badge, Button, Drawer, Group, Image, Menu as MantineMenu, Modal, Paper, SimpleGrid, Stack, Table, Text, TextInput, Textarea, ThemeIcon, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useDispatch } from "react-redux";
import { Boxes, Bell, Check, CheckCheck, ChevronDown, CreditCard, CircleDollarSign, LayoutDashboard, LogOut, Menu, Moon, MoreHorizontal, Package, Plus, Search, Settings, ShieldCheck, ShoppingBag, Star, Store, Sun, Tags, Trash2, UserRound, UserRoundSearch, Users, Warehouse } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { formatPrice } from "../../components/product/productOptions";
import { useGetWorkspaceProductsQuery } from "../../redux/auth/productApi";
import { useGetPaymentStatsQuery, useGetWorkspaceOrdersQuery } from "../../redux/auth/adminApi";
import { useCreateWorkspaceMutation, useGetMyWorkspacesQuery } from "../../redux/auth/workspaceApi";
import { useGetProfileQuery, useLogoutMutation } from "../../redux/auth/authApi";
import { useDeleteAllNotificationsMutation, useDeleteNotificationMutation, useGetNotificationsQuery, useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation } from "../../redux/auth/notificationApi";
import { api } from "../../redux/api/api";
import { clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import adminDashboardStyles from "./adminDashboardStyles";
import AdminSection from "./AdminSection";
import ActionMenu from "../../components/common/ActionMenu";
import UserAvatar from "../../components/common/UserAvatar";

const adminOverviewStyles = `
.admin-overview-top{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(280px,1fr);gap:14px;margin-bottom:14px}
.admin-overview-bottom{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(220px,.9fr) minmax(210px,.75fr);gap:14px;margin-bottom:14px}
.admin-overview-top,.admin-overview-bottom{width:100%;box-sizing:border-box;align-items:stretch}
.admin-dashboard{width:100%;box-sizing:border-box}.admin-main{width:auto;min-width:0;flex:1 1 auto;box-sizing:border-box}.admin-content{width:100%;box-sizing:border-box}
.admin-overview-card{min-width:0;padding:15px 16px;border:1px solid #e9e7ee;border-radius:11px;background:#fff;box-shadow:0 3px 12px #28203204}
.admin-overview-card h2{font-size:13px;font-weight:650;letter-spacing:-.2px}
.admin-overview-svg{width:100%;height:auto;overflow:visible}
.admin-overview-gridline{stroke:#efedf3;stroke-width:1}
.admin-overview-line{fill:none;stroke:#7950e8;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.admin-overview-bar{fill:#ded4fa}.admin-overview-bar.active{fill:#8053ea}
.admin-overview-table th{color:#8c8995;font-size:9px;font-weight:600}.admin-overview-table td{font-size:10px;border-color:#efedf3}
.admin-overview-status-ring{display:grid;width:112px;height:112px;place-items:center;margin:5px auto 12px;border-radius:50%;background:conic-gradient(#7448e8 0 var(--ring-a),#a989ef var(--ring-a) var(--ring-b),#67c3a8 var(--ring-b) var(--ring-c),#55a9e8 var(--ring-c) 100%)}
.admin-overview-status-hole{display:grid;width:72px;height:72px;place-content:center;border-radius:50%;background:#fff;text-align:center}
.admin-overview-legend{display:grid;gap:7px}.admin-overview-legend-row{display:flex;align-items:center;justify-content:space-between;gap:7px;color:#777580;font-size:10px}.admin-overview-dot{width:7px;height:7px;border-radius:50%}
.admin-overview-banner{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 16px;border:1px solid #eee8fb;border-radius:10px;background:#f8f5ff}
.admin-topbar{justify-content:flex-start;gap:22px}.admin-topbar-context{display:flex;flex:0 0 auto;align-items:center;gap:9px;white-space:nowrap}.admin-topbar-brand-mark{display:grid;width:28px;height:28px;place-items:center;border-radius:7px;color:#fff;background:#7448e8}.admin-topbar-brand{color:#24232b;font-size:13px;font-weight:700;letter-spacing:-.25px}.admin-topbar-divider{width:1px;height:22px;background:#ebe9f1}.admin-topbar-page{color:#34313c;font-size:14px;font-weight:650}.admin-search{width:min(320px,34vw);margin-left:auto}.admin-top-actions{flex:0 0 auto}
.admin-dashboard{padding:0}.admin-sidebar{inset:0 auto 0 0;border-radius:0}.admin-main{min-height:100vh;border-radius:0}
.admin-dashboard[data-theme="dark"] .admin-topbar-brand,.admin-dashboard[data-theme="dark"] .admin-topbar-page{color:#f3f1f8}.admin-dashboard[data-theme="dark"] .admin-topbar-divider{background:#393742}
@media(max-width:1250px){.admin-overview-bottom{grid-template-columns:minmax(0,1.25fr) minmax(220px,.9fr)}.admin-overview-status-card{grid-column:1/-1}}
@media(max-width:1000px){.admin-overview-top{grid-template-columns:minmax(0,1fr)}.admin-overview-bottom{grid-template-columns:minmax(0,1fr) minmax(220px,.85fr)}.admin-overview-status-card{grid-column:auto}}
@media(max-width:820px){.admin-overview-top,.admin-overview-bottom{grid-template-columns:1fr}.admin-overview-status-card{grid-column:auto}.admin-topbar{gap:10px}.admin-topbar-brand{display:none}.admin-search{width:auto;flex:1;margin-left:0}}
@media(max-width:820px){.admin-main{width:100%;margin-left:0}}
.admin-dashboard[data-theme="dark"]{--admin-ink:#f3f1f8;--admin-muted:#aaa8b4;--admin-line:#393742;background:#111116;color:var(--admin-ink)}
.admin-dashboard[data-theme="dark"] .admin-sidebar,.admin-dashboard[data-theme="dark"] .admin-main{background:#1a1921;color:#f3f1f8;border-color:#34323d}
.admin-dashboard[data-theme="dark"] .admin-sidebar{box-shadow:0 8px 26px #0005}
.admin-dashboard[data-theme="dark"] .admin-brand,.admin-dashboard[data-theme="dark"] .admin-nav-link{color:#d1cfda}
.admin-dashboard[data-theme="dark"] .admin-nav-link:hover{background:#292733;color:#fff}
.admin-dashboard[data-theme="dark"] .admin-nav-link.active{background:#342a4c;color:#d8c7ff}
.admin-dashboard[data-theme="dark"] .admin-overview-card,.admin-dashboard[data-theme="dark"] .admin-overview-status-hole,.admin-dashboard[data-theme="dark"] .admin-panel,.admin-dashboard[data-theme="dark"] .admin-stat-card,.admin-dashboard[data-theme="dark"] .admin-content .mantine-Paper-root{background:#211f29!important;color:#f3f1f8;border-color:#393742}
.admin-dashboard[data-theme="dark"] .admin-overview-banner{background:#2d263a;border-color:#45395c}
.admin-dashboard[data-theme="dark"] .admin-overview-gridline{stroke:#3b3944}
.admin-dashboard[data-theme="dark"] .admin-overview-table td,.admin-dashboard[data-theme="dark"] .admin-overview-table th{border-color:#393742;color:#d1cfda}
.admin-dashboard[data-theme="dark"] .mantine-Table-tbody tr:hover{background:#292733}
`;

const initialValues = { name: "", slug: "", description: "", logo: "" };
const emptyProducts = [];
const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, section: "dashboard" },
  { label: "Orders", icon: Package, section: "orders" },
  { label: "Products", icon: ShoppingBag, section: "products" },
  { label: "Categories", icon: Tags, section: "categories" },
  { label: "Inventory", icon: Warehouse, section: "inventory" },
  { label: "Customers", icon: Users, section: "customers" },
  { label: "Reviews", icon: Star, section: "reviews" },
  { label: "Payments", icon: CreditCard, section: "payments" },
];
const adminPageLabels = { dashboard: "Dashboard", orders: "Orders", products: "Products", categories: "Categories", customers: "Customers", inventory: "Inventory", reviews: "Reviews", payments: "Payments" };

export default function AdminDashboard({ colorScheme = "light", toggleColorScheme = () => {} }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { section: routeSection } = useParams();
  const activeSection = routeSection || "dashboard";
  const dispatch = useDispatch();
  const [opened, { open, close }] = useDisclosure(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { currentData, isLoading, isError, refetch } = useGetMyWorkspacesQuery();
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
  const selectedWorkspace = workspaces[0];
  const { currentData: productsResponse, isLoading: productsLoading } =
    useGetWorkspaceProductsQuery({ workspaceId: selectedWorkspace?._id }, { skip: !selectedWorkspace?._id || activeSection !== "dashboard" });
  const { currentData: ordersResponse, isLoading: ordersLoading } = useGetWorkspaceOrdersQuery(
    { workspaceId: selectedWorkspace?._id, page: 1, limit: 100 },
    { skip: !selectedWorkspace?._id || activeSection !== "dashboard" },
  );
  const { currentData: paymentsResponse, isLoading: paymentsLoading } = useGetPaymentStatsQuery(undefined, {
    skip: !selectedWorkspace?._id || activeSection !== "dashboard",
  });
  const products = productsResponse?.products || emptyProducts;
  const orders = ordersResponse?.data || emptyProducts;
  const paymentGroups = paymentsResponse?.data || emptyProducts;
  const collectedRevenue = paymentGroups.filter((payment) => ["pending", "processing", "success"].includes(payment._id)).reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const customerCount = new Set(orders.map((order) => order.user?._id || order.user?.email).filter(Boolean)).size;
  const notifications = (notificationsQuery.currentData?.data || []).filter((item) => item.type === "order" && (!item.workspace || !selectedWorkspace?._id || String(item.workspace?._id || item.workspace) === String(selectedWorkspace._id)));
  const unreadNotifications = notifications.filter((item) => !item.isRead);

  useEffect(() => {
    if (selectedWorkspace?._id && notifications.some((item) => item.type === "order")) {
      dispatch(api.util.invalidateTags(["Orders", "Products", "Payments"]));
    }
  }, [dispatch, notificationsQuery.currentData?.data, selectedWorkspace?._id]);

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
  return (
    <div className="admin-dashboard" data-theme={colorScheme}>
      <style>{adminDashboardStyles + adminOverviewStyles}</style>
      <aside className={`admin-sidebar${sidebarOpen ? " is-open" : ""}`}>
        <Link to="/admin" className="admin-brand"><span className="admin-brand-mark"><Boxes size={19} /></span><span>HiFashionHub</span></Link>
        <div className="admin-nav-label">GENERAL</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navItems.map(({ label, icon, section }) => <Link key={label} to={section === "dashboard" ? "/admin" : `/admin/${section}`} onClick={() => setSidebarOpen(false)} className={`admin-nav-link${activeSection === section ? " active" : ""}`}>{createElement(icon, { size: 18, strokeWidth: 1.8 })}<span>{label}</span></Link>)}
        </nav>
        <div className="admin-nav-label account-label">ACCOUNT</div>
        <nav className="admin-nav" aria-label="Account navigation">
          <Link to="/admin/account/profile" onClick={() => setSidebarOpen(false)} className={`admin-nav-link${pathname.startsWith("/admin/account") ? " active" : ""}`}><Settings size={18} strokeWidth={1.8} /><span>Settings</span></Link>
          <button type="button" disabled={isSigningOut} className="admin-nav-link admin-logout" onClick={signOut}><LogOut size={18} strokeWidth={1.8} /><span>{isSigningOut ? "Signing out…" : "Sign out"}</span></button>
        </nav>
        <div className="admin-sidebar-foot">Store workspace · {selectedWorkspace?.name || "Overview"}</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <Button className="admin-mobile-menu" variant="subtle" color="dark" onClick={() => setSidebarOpen((value) => !value)} aria-label="Toggle admin menu"><Menu size={20} /></Button>
          <div className="admin-topbar-context"><span className="admin-topbar-brand-mark"><Boxes size={16} /></span><span className="admin-topbar-brand">HiFashionHub</span><span className="admin-topbar-divider" /><span className="admin-topbar-page">{adminPageLabels[activeSection] || "Dashboard"}</span></div>
          <div className="admin-search"><Search size={17} /><input aria-label="Search products" placeholder="Search stock, orders, products" onKeyDown={(event) => { if (event.key === "Enter") document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }} /></div>
          <Group gap={10} className="admin-top-actions"><ActionIcon variant="default" aria-label={`Switch to ${colorScheme === "dark" ? "light" : "dark"} theme`} onClick={toggleColorScheme}>{colorScheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</ActionIcon><Button variant="subtle" color="gray" aria-label={`Notifications${unreadNotifications.length ? `, ${unreadNotifications.length} unread` : ""}`} onClick={() => setNotificationsOpen(true)} leftSection={<Bell size={17} />}>{unreadNotifications.length > 0 && <Badge size="xs" color="violet" circle>{unreadNotifications.length}</Badge>}</Button><ActionMenu label={admin?.fullName || "Administrator account"} radius="md" items={[
            { label: "Personal information", icon: <UserRound size={16} />, to: "/admin/account/profile" },
            { label: "Sign-in & security", icon: <ShieldCheck size={16} />, to: "/admin/account/security" },
            { label: "Workspace settings", icon: <Store size={16} />, to: "/admin/account/workspaces" },
          { label: "Sign out", icon: <LogOut size={16} />, action: signOut, disabled: isSigningOut, danger: true },
          ]} target={<Button className="admin-account-trigger" variant="subtle" color="gray" aria-label="Open admin account menu" rightSection={<ChevronDown size={14} />}><UserAvatar user={admin} size={32} radius="xl" color="gray" variant="light" /><span className="admin-account-name">My account</span></Button>} /></Group>
        </header>

        <div className="admin-content">
          {activeSection === "dashboard" && <div className="admin-heading-row">
            <div><Text className="admin-eyebrow">STORE ADMINISTRATION</Text><Title order={1} className="admin-heading">Dashboard</Title><Text c="dimmed" size="sm">Here’s what’s happening with your {selectedWorkspace?.name || "store workspace"} today.</Text></div>
            <Group gap="sm"><Button variant="default" rightSection={<ChevronDown size={15} />} className="admin-period">{workspaces.length ? `${workspaces.length} workspace${workspaces.length === 1 ? "" : "s"}` : "No workspaces"}</Button>{workspaces.length === 0 && <Button color="dark" leftSection={<Plus size={16} />} onClick={open}>Create workspace</Button>}</Group>
          </div>}

          {activeSection !== "dashboard" ? isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <AdminSection section={activeSection} workspace={selectedWorkspace} workspaces={workspaces} /> : isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <>
            <SimpleGrid cols={{ base: 1, xs: 2, xl: 4 }} spacing="md" className="admin-stat-grid">
              <StatCard label="Total revenue" value={paymentsLoading ? "—" : formatPrice(collectedRevenue)} note="Purchased order value" tone="peach" icon={CircleDollarSign} />
              <StatCard label="Total orders" value={ordersLoading ? "—" : (ordersResponse?.pagination?.total ?? orders.length).toLocaleString()} note="Orders in your workspace" tone="sage" icon={ShoppingBag} />
              <StatCard label="Total customers" value={ordersLoading ? "—" : customerCount.toLocaleString()} note="From recent orders" tone="blue" icon={UserRoundSearch} />
              <StatCard label="Total profit" value="—" note="Profit data is not available" tone="rose" icon={CreditCard} />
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

      <Drawer opened={notificationsOpen} onClose={() => setNotificationsOpen(false)} position="right" title={<Group justify="space-between" wrap="nowrap" style={{ width: "100%" }}><Text fw={600}>Order notifications</Text><MantineMenu position="bottom-end" withinPortal><MantineMenu.Target><ActionIcon variant="subtle" color="gray" aria-label="Notification actions"><MoreHorizontal size={19} /></ActionIcon></MantineMenu.Target><MantineMenu.Dropdown><MantineMenu.Item leftSection={<CheckCheck size={15} />} disabled={!unreadNotifications.length || markingAllRead} onClick={() => markAllNotificationsRead().unwrap().then(() => toast.success("All notifications marked as read.")).catch((error) => toast.error(error?.data?.message || "Unable to update notifications."))}>Mark all as read</MantineMenu.Item><MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} disabled={!notifications.length || deletingAllNotifications} onClick={() => deleteAllNotifications().unwrap().then(() => toast.success("All notifications removed.")).catch((error) => toast.error(error?.data?.message || "Unable to remove notifications."))}>Remove all</MantineMenu.Item></MantineMenu.Dropdown></MantineMenu></Group>} size="sm">
        <Stack gap="sm">
          <Text size="sm" c="dimmed">New customer orders for your workspace</Text>
          {notificationsQuery.isLoading ? <LoadingState label="Loading notifications" /> : notificationsQuery.isError ? <ErrorAlert title="Notifications could not load" onRetry={notificationsQuery.refetch} /> : notifications.length ? notifications.map((item) => <Paper key={item._id} withBorder radius="md" p="sm" style={{ background: item.isRead ? undefined : "#faf7ff", boxShadow: "0 5px 14px rgba(32, 28, 45, 0.07)" }}><Group justify="space-between" align="flex-start" wrap="nowrap"><div style={{ minWidth: 0, cursor: "pointer" }} onClick={() => { setNotificationsOpen(false); navigate("/admin/orders"); }}><Group gap="xs"><Bell size={15} color="#7448e8" /><Text size="sm" fw={600}>{item.title}</Text>{!item.isRead && <Badge size="xs" color="violet">New</Badge>}</Group><Text size="xs" c="dimmed" mt={5}>{item.message}</Text><Text size="xs" c="dimmed" mt={5}>{formatDateTime(item.createdAt)}</Text></div><MantineMenu position="bottom-end" withinPortal><MantineMenu.Target><ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${item.title}`}><MoreHorizontal size={17} /></ActionIcon></MantineMenu.Target><MantineMenu.Dropdown><MantineMenu.Item leftSection={<Check size={15} />} disabled={item.isRead} onClick={() => markNotificationRead(item._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to update notification."))}>Mark as read</MantineMenu.Item><MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} onClick={() => deleteNotification(item._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to remove notification."))}>Remove</MantineMenu.Item></MantineMenu.Dropdown></MantineMenu></Group></Paper>) : <div className="admin-empty"><Bell size={24} /><Text fw={600}>No order notifications</Text><Text size="sm" c="dimmed">New customer orders will show here.</Text></div>}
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

function StatCard({ label, value, note, tone, icon }) {
  const iconColors = { peach: ["#7448e8", "#f2edff"], sage: ["#13a579", "#e9f8f2"], blue: ["#458fe3", "#eaf3ff"], rose: ["#e39841", "#fff4e8"] };
  const [color, background] = iconColors[tone] || iconColors.peach;
  return <Paper className={`admin-stat-card tone-${tone}`} withBorder style={{ minHeight: 68, padding: "9px 12px", display: "flex", alignItems: "center", gap: 10 }}>
    <span style={{ display: "grid", width: 32, height: 32, flex: "0 0 auto", placeItems: "center", borderRadius: 9, color, background }}>{createElement(icon, { size: 16, strokeWidth: 1.8 })}</span>
    <div style={{ minWidth: 0 }}><Text size="xs" c="dimmed" lineClamp={1}>{label}</Text><Text fw={650} style={{ fontSize: 18, lineHeight: 1.15 }} lineClamp={1}>{value}</Text><Text size="10px" c="dimmed" lineClamp={1}>{note}</Text></div>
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
  const points = months.map((month, index) => `${34 + index * 82},${160 - (month.revenue / maximum) * 112}`).join(" ");
  const totalRevenue = months.reduce((sum, month) => sum + month.revenue, 0);
  return <Paper className="admin-overview-card"><Group justify="space-between" mb="xs"><div><Title order={2}>Revenue overview</Title><Text size="xs" c="dimmed">Monthly order value from the latest 100 orders</Text></div><Badge variant="light" color="violet">Last 6 months</Badge></Group>
    {loading ? <LoadingState label="Loading revenue overview" /> : <><Group gap="md" mb={5}><Group gap={6}><span className="admin-overview-dot" style={{ background: "#7950e8" }} /><Text size="xs" c="dimmed">Order revenue</Text></Group><Text size="sm" fw={650}>{formatPrice(totalRevenue)}</Text></Group><svg className="admin-overview-svg" viewBox="0 0 440 202" role="img" aria-label="Monthly order revenue line chart">{[35, 75, 115, 155].map((y) => <line key={y} x1="30" x2="430" y1={y} y2={y} className="admin-overview-gridline" />)}<polyline points={points} className="admin-overview-line" />{months.map((month, index) => <text key={month.key} x={34 + index * 82} y="188" textAnchor="middle" fill="#92909b" fontSize="10">{month.label}</text>)}</svg></>}
  </Paper>;
}

function AnalyticsOverview({ orders, loading }) {
  const months = getMonthSeries(orders);
  const maximum = Math.max(1, ...months.map((month) => month.orders));
  const recentSixOrders = months.reduce((sum, month) => sum + month.orders, 0);
  return <Paper className="admin-overview-card"><Group justify="space-between" mb="md"><div><Title order={2}>Analytics</Title><Text size="xs" c="dimmed">Orders by month</Text></div><Badge variant="light" color="gray">6 months</Badge></Group>
    {loading ? <LoadingState label="Loading analytics" /> : <><Group justify="space-between" mb="sm"><div><Text size="xs" c="dimmed">Orders in period</Text><Text fw={650} size="lg">{recentSixOrders.toLocaleString()}</Text></div><Text size="xs" c="teal">Workspace activity</Text></Group><svg className="admin-overview-svg" viewBox="0 0 360 190" role="img" aria-label="Orders by month bar chart">{[40, 80, 120, 160].map((y) => <line key={y} x1="22" x2="350" y1={y} y2={y} className="admin-overview-gridline" />)}{months.map((month, index) => { const height = Math.max(5, (month.orders / maximum) * 105); return <g key={month.key}><rect className={`admin-overview-bar${index === months.length - 1 ? " active" : ""}`} x={37 + index * 52} y={160 - height} width="26" height={height} rx="5" /><text x={50 + index * 52} y="180" textAnchor="middle" fill="#92909b" fontSize="10">{month.label}</text></g>; })}</svg></>}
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
    { key: "active", label: "In progress", color: "#7448e8", count: orders.filter((order) => ["pending", "confirmed", "processing"].includes(order.orderStatus)).length },
    { key: "shipped", label: "Shipped", color: "#a989ef", count: orders.filter((order) => order.orderStatus === "shipped").length },
    { key: "delivered", label: "Delivered", color: "#67c3a8", count: orders.filter((order) => order.orderStatus === "delivered").length },
    { key: "cancelled", label: "Cancelled", color: "#55a9e8", count: orders.filter((order) => order.orderStatus === "cancelled").length },
  ];
  const values = states.map((state) => total ? state.count / Math.max(orders.length, 1) * 100 : 0);
  const ring = { "--ring-a": `${values[0]}%`, "--ring-b": `${values[0] + values[1]}%`, "--ring-c": `${values[0] + values[1] + values[2]}%` };
  return <Paper className="admin-overview-card admin-overview-status-card"><Group justify="space-between"><div><Title order={2}>Order status</Title><Text size="xs" c="dimmed">Latest {orders.length} orders</Text></div><Badge variant="light" color="violet">{total.toLocaleString()} total</Badge></Group><div className="admin-overview-status-ring" style={ring}><div className="admin-overview-status-hole"><Text size="sm" fw={650}>{orders.length}</Text><Text size="10px" c="dimmed">orders</Text></div></div><div className="admin-overview-legend">{states.map((state) => <div className="admin-overview-legend-row" key={state.key}><Group gap={7}><span className="admin-overview-dot" style={{ background: state.color }} />{state.label}</Group><span>{state.count}</span></div>)}</div></Paper>;
}

function formatDateTime(value) { return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""; }
