import { ActionIcon, Badge, Button, Drawer, Group, Indicator, Modal, Paper, Pagination, PasswordInput, Select, SimpleGrid, Stack, Table, Text, TextInput, Title } from "@mantine/core";
import { useState } from "react";
import { useFormik } from "formik";
import { useParams } from "react-router-dom";
import { Activity, Bell, ChevronDown, CreditCard, LayoutDashboard, LogOut, Menu, Moon, Package, ShieldCheck, ShoppingBag, Star, Store, Sun, UserRound, Users } from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { api } from "../../redux/api/api";
import { clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import { useGetProfileQuery, useLogoutMutation } from "../../redux/auth/authApi";
import { useCreatePlatformAdminMutation, useGetPlatformOrdersQuery, useGetPlatformPaymentsQuery, useGetPlatformProductsQuery, useGetPlatformReviewsQuery, useGetPlatformUsersQuery, useGetPlatformWorkspacesQuery, useGetSuperAdminDashboardQuery, useGetSuperAdminSystemHealthQuery, useUpdatePlatformOrderStatusMutation, useUpdatePlatformProductStatusMutation, useUpdatePlatformReviewStatusMutation, useUpdatePlatformUserRoleMutation, useUpdatePlatformUserStatusMutation, useUpdatePlatformWorkspaceStatusMutation } from "../../redux/auth/superAdminApi";
import ActionMenu from "../../components/common/ActionMenu";
import UserAvatar from "../../components/common/UserAvatar";
import NotificationDrawer from "../../components/layout/NotificationDrawer";
import useBellRing from "../../hooks/useBellRing";
import SuperAdminSidebarNav, { superAdminSidebarStyles } from "./SuperAdminSidebarNav";
import SuperAdminModulePage from "./SuperAdminModulePage";
import SuperAdminTopSearch, { superAdminTopbarStyles } from "./SuperAdminTopSearch";
import { findNavItem } from "./superAdminNav";
import adminDashboardStyles from "./adminDashboardStyles";
import portalTheme from "./portalTheme";
import adminTheme from "./adminTheme";
import { superAdminStellar } from "./stellarTheme";
import adminPolish from "./adminPolishStyles";
import { useGetNotificationsQuery } from "../../redux/auth/notificationApi";

const metrics = [
  ["totalUsers", "Customers"],
  ["totalAdmins", "Admins"],
  ["totalWorkspaces", "Workspaces"],
  ["activeWorkspaces", "Active workspaces"],
  ["totalProducts", "Products"],
  ["activeProducts", "Active products"],
];
const superAdminMenus = [
  { label: "Dashboard", section: "dashboard", icon: LayoutDashboard },
  { label: "Users & admins", section: "accounts", icon: Users },
  { label: "Workspaces", section: "workspaces", icon: Store },
  { label: "Products", section: "products", icon: Package },
  { label: "Orders", section: "orders", icon: ShoppingBag },
  { label: "Payments", section: "payments", icon: CreditCard },
  { label: "Reviews", section: "reviews", icon: Star },
  { label: "System health", section: "system", icon: Activity },
];

const pageSubtitles = {
  dashboard: "A snapshot of the whole platform.",
  accounts: "Customers and store admins across every store.",
  workspaces: "Every store and who runs it.",
  products: "Products listed across the platform.",
  orders: "Orders placed across all stores.",
  payments: "Payments collected across all stores.",
  reviews: "Customer reviews waiting on moderation and approved ones.",
  system: "Health of the services the platform runs on.",
};

export default function SuperAdminDashboard({ colorScheme = "light", toggleColorScheme = () => {} }) {
  const { section: routeSection } = useParams();
  const soonSlug = routeSection && findNavItem(routeSection) ? routeSection : null;
  const section = soonSlug ? "soon" : superAdminMenus.some((item) => item.section === routeSection) ? routeSection : "dashboard";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { currentData, isLoading, isError, refetch } = useGetSuperAdminDashboardQuery();
  const { currentData: profileResponse } = useGetProfileQuery();
  const superAdmin = profileResponse?.data;
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsQuery = useGetNotificationsQuery(superAdmin?._id, { skip: !superAdmin?._id, pollingInterval: 60_000 });
  const unreadCount = notificationsQuery.currentData?.data?.filter((item) => !item.isRead).length || 0;
  const ringKey = useBellRing(unreadCount, notificationsQuery.isSuccess);
  const [logout, { isLoading: isSigningOut }] = useLogoutMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const signOut = async () => {
    try { await logout().unwrap(); }
    catch (error) {
      if (error?.status !== 401) {
        toast.error(error?.data?.message || "Unable to sign out.");
        return;
      }
    }
    clearSessionHints();
    dispatch(api.util.resetApiState());
    navigate("/superadmin/login", { replace: true });
  };
  const data = currentData?.data;

  const pageTitle = section === "soon" ? (findNavItem(soonSlug)?.item.label || "Coming soon") : superAdminMenus.find((item) => item.section === section)?.label || "Dashboard";
  return <>
    <style>{adminDashboardStyles + adminTheme.replaceAll(".admin-dashboard", ".superadmin-shell") + superAdminSidebarStyles + portalTheme + superAdminTopbarStyles + adminPolish.replaceAll(".admin-dashboard", ".superadmin-shell") + superAdminStellar + `.superadmin-shell{min-height:100vh;background:#f6f6f6;display:flex;color:#111111}.superadmin-sidebar{position:fixed;inset:0 auto 0 0;height:100vh;overflow-y:auto;z-index:20;width:248px;box-sizing:border-box;background:#111111;color:#fff;padding:22px 16px;display:flex;flex-direction:column;gap:24px}.superadmin-brand{display:flex;align-items:center;gap:10px;padding:4px 8px 10px;font-size:18px;font-weight:700}.superadmin-brand-mark{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#2b2b2b}.superadmin-nav{display:grid;gap:5px}.superadmin-nav-label{padding:0 10px;color:#b9b9b9;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}.superadmin-nav-link{height:42px;padding:0 10px;border-radius:8px;display:flex;align-items:center;gap:12px;color:#f1f1f1;text-decoration:none;font-size:13px}.superadmin-nav-link:hover{background:#2f2f2f;color:#fff}.superadmin-nav-link.active{background:#fff;color:#111;font-weight:600}.superadmin-nav-link.active svg{color:#111}.superadmin-sidebar-foot{margin-top:auto;color:#cccccc;font-size:11px;padding:10px}.superadmin-main{flex:1;min-width:0;margin-left:248px;padding:0 28px 22px;box-sizing:border-box;min-height:100vh}.superadmin-topbar{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:26px;padding:15px 0;background:#f6f6f6f2;backdrop-filter:blur(12px)}.superadmin-content{width:100%;max-width:none;margin:0}.superadmin-mobile-menu{display:none}.superadmin-shell[data-theme="dark"]{background:#121212;color:#f2f2f2}.superadmin-shell[data-theme="dark"] .superadmin-main{color:#f2f2f2}.superadmin-shell[data-theme="dark"] .superadmin-topbar{background:#121212f2}.superadmin-shell[data-theme="dark"] .superadmin-main .mantine-Paper-root{background:#242424;color:#f2f2f2;border-color:#3b3b3b}.superadmin-shell[data-theme="dark"] .superadmin-main .mantine-Table-thead th{color:#cacaca}.superadmin-shell[data-theme="dark"] .superadmin-main .mantine-Table-tbody tr:hover{background:#2f2f2f}@media(max-width:820px){.superadmin-sidebar{display:none}.superadmin-main{margin-left:0;padding:0 16px 16px}.superadmin-mobile-menu{display:inline-flex}}`}</style>
    <div className="superadmin-shell" data-theme={colorScheme}>
      <aside className="superadmin-sidebar nv"><div className="superadmin-brand"><span className="superadmin-brand-mark"><Store size={19} /></span><span className="sa-brand-copy"><strong>Ecommerce SaaS</strong><small>Super Admin Control Center</small></span></div><SuperAdminSidebarNav onSignOut={signOut} signingOut={isSigningOut} /><div className="superadmin-sidebar-foot">Super Admin</div></aside>
      <main className="superadmin-main"><header className="superadmin-topbar">
          <Button className="superadmin-mobile-menu" variant="default" p={8} onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={18} /></Button>
          <SuperAdminTopSearch />
          <Group gap={10} className="admin-top-actions">
            <ActionIcon variant="default" aria-label={`Switch to ${colorScheme === "dark" ? "light" : "dark"} theme`} onClick={toggleColorScheme}>{colorScheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</ActionIcon>
            <Indicator key={`dot-${ringKey}`} classNames={{ indicator: ringKey ? "badge-blink-dot" : undefined }} label={unreadCount > 9 ? "9+" : unreadCount} size={16} color="violet" disabled={!unreadCount} offset={4}>
              <ActionIcon variant="default" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} onClick={() => setNotificationsOpen(true)}><Bell size={17} /></ActionIcon>
            </Indicator>
            <ActionMenu label={superAdmin?.fullName || "Super administrator"} radius="md" items={[
              { label: "Personal information", icon: <UserRound size={16} />, to: "/superadmin/account/profile" },
              { label: "Sign-in & security", icon: <ShieldCheck size={16} />, to: "/superadmin/account/security" },
              { label: "Users & admins", icon: <Users size={16} />, to: "/superadmin/accounts" },
              { label: "System health", icon: <Activity size={16} />, to: "/superadmin/system" },
              { label: "Sign out", icon: <LogOut size={16} />, action: signOut, disabled: isSigningOut, danger: true },
            ]} target={<Button className="admin-account-trigger" variant="subtle" color="gray" aria-label="Open super admin account menu" rightSection={<ChevronDown size={14} />}><UserAvatar user={superAdmin} size={32} radius="xl" color="gray" variant="light" /><span className="admin-account-name">My account</span></Button>} />
          </Group>
        </header>
        <div className="superadmin-content">{section !== "soon" && <div className="admin-heading-row"><div><Title order={1} className="admin-heading">{pageTitle}</Title><Text c="dimmed" size="sm">{pageSubtitles[section]}</Text></div></div>}{section === "soon" && <SuperAdminModulePage slug={soonSlug} />}{section === "dashboard" && <Stack gap="lg">{isLoading ? <LoadingState label="Loading dashboard" /> : isError ? <ErrorAlert title="Dashboard could not load" onRetry={refetch} /> : <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">{metrics.map(([key, label]) => <Paper key={key} withBorder radius="md" p="lg"><Text size="sm" c="dimmed">{label}</Text><Title order={2} mt="xs">{data?.[key] ?? 0}</Title></Paper>)}</SimpleGrid>}<SystemHealthPanel /></Stack>}
          {section === "accounts" && <PlatformUsersPanel />}{section === "workspaces" && <PlatformWorkspacesPanel />}{section === "products" && <PlatformProductsPanel />}{section === "orders" && <PlatformOrdersPanel />}{section === "payments" && <PlatformPaymentsPanel />}{section === "reviews" && <PlatformReviewsPanel />}{section === "system" && <SystemHealthPanel />}
        </div>
      </main>
    </div>
    <NotificationDrawer open={notificationsOpen} handleClose={() => setNotificationsOpen(false)} signedIn query={notificationsQuery} />
    <Drawer opened={mobileNavOpen} onClose={() => setMobileNavOpen(false)} title="Super admin menu" size="288px" classNames={{ content: "sa-noscrollbar", body: "sa-noscrollbar" }} styles={{ content: { background: colorScheme === "dark" ? "#ffffff" : "#0e0e0e" }, header: { background: colorScheme === "dark" ? "#ffffff" : "#0e0e0e", color: colorScheme === "dark" ? "#2d2d2d" : "#fff" }, title: { fontWeight: 600 }, close: { color: colorScheme === "dark" ? "#2d2d2d" : "#fff" }, body: { padding: "0 12px 16px" } }}><div className={`nv ${colorScheme === "dark" ? "nv-white" : "nv-black"}`}><SuperAdminSidebarNav onNavigate={() => setMobileNavOpen(false)} onSignOut={signOut} signingOut={isSigningOut} /></div></Drawer>
  </>;
}

function SystemHealthPanel() {
  const { currentData, isLoading, isError, refetch } = useGetSuperAdminSystemHealthQuery();
  const health = currentData?.data;
  const services = health?.services || {};
  const rows = [
    ["database", "MongoDB"], ["redis", "Redis cache"], ["elasticsearch", "Elasticsearch"], ["socket", "Live notifications"],
  ];
  const uptime = Math.floor(Number(health?.uptimeSeconds) || 0);
  const formatUptime = `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`;
  return <Paper withBorder radius="md" p="lg">
    <Stack gap="md">
      <GroupLine title="System health" action={health && <Badge color={health.overall === "healthy" ? "teal" : "yellow"} variant="light">{health.overall}</Badge>} />
      {isLoading ? <LoadingState label="Checking connected services" minHeight={100} /> : isError ? <ErrorAlert title="System health is unavailable" onRetry={refetch} /> : <>
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">{rows.map(([key, label]) => <Paper key={key} withBorder radius="md" p="sm"><Stack gap={6}><Text size="xs" c="dimmed">{label}</Text><Badge w="fit-content" color={services[key]?.status === "healthy" ? "teal" : "red"} variant="light">{services[key]?.status || "unknown"}</Badge>{key === "socket" && <Text size="xs" c="dimmed">{services.socket?.connectedClients || 0} connected clients</Text>}</Stack></Paper>)}</SimpleGrid>
        <Text size="xs" c="dimmed">Process uptime: {formatUptime} · Memory: {Math.round((health?.memory?.rss || 0) / 1048576)} MB · Updated {health?.checkedAt ? new Date(health.checkedAt).toLocaleTimeString() : "—"}</Text>
      </>}
    </Stack>
  </Paper>;
}

function PlatformUsersPanel() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [adminModal, setAdminModal] = useState(false);
  const { currentData, isLoading, isError, refetch } = useGetPlatformUsersQuery({ search, role, status, page, limit: 10 });
  const [createAdmin, { isLoading: creating }] = useCreatePlatformAdminMutation();
  const [updateStatus, { isLoading: changingStatus }] = useUpdatePlatformUserStatusMutation();
  const [updateRole, { isLoading: changingRole }] = useUpdatePlatformUserRoleMutation();
  const rows = Array.isArray(currentData?.users) ? currentData.users : [];
  const pages = Math.max(1, Number(currentData?.pagination?.totalPages) || 1);
  const form = useFormik({
    initialValues: { fullName: "", email: "", phone: "", password: "" },
    validate: (values) => {
      const errors = {};
      if (!values.fullName.trim()) errors.fullName = "Name is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email.";
      if (values.password.length < 8) errors.password = "Use at least 8 characters.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      try {
        await createAdmin({ ...values, fullName: values.fullName.trim(), email: values.email.trim(), phone: values.phone.trim(), cacheArgs: { search, role, status, page, limit: 10 } }).unwrap();
        toast.success("Admin account created.");
        actions.resetForm();
        setAdminModal(false);
      } catch (error) { toast.error(error?.data?.message || "Unable to create admin account."); }
    },
  });
  const handleStatus = async (user) => {
    const isActive = user.status === "suspended" ? true : false;
    try { await updateStatus({ userId: user._id, isActive, cacheArgs: { search, role, status, page, limit: 10 } }).unwrap(); toast.success(isActive ? "Account activated." : "Account suspended; active sessions were ended."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update account status."); }
  };
  const handleRole = async (userId, nextRole) => {
    if (!nextRole) return;
    try { await updateRole({ userId, role: nextRole, cacheArgs: { search, role, status, page, limit: 10 } }).unwrap(); toast.success("Account role updated."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update account role."); }
  };

  return <Paper withBorder radius="md" p="lg"><Stack gap="md">
    <Group justify="space-between"><Stack gap={3}><Title order={2} size="h3">User and admin management</Title><Text size="sm" c="dimmed">Search accounts, assign customer/admin roles, suspend accounts, or create an admin.</Text></Stack><Button color="dark" onClick={() => setAdminModal(true)}>Create admin</Button></Group>
    <Group grow align="flex-end"><TextInput label="Search accounts" placeholder="Name or email" value={search} onChange={(event) => { setPage(1); setSearch(event.currentTarget.value); }} /><Select label="Role" clearable data={[{ value: "user", label: "Customer" }, { value: "admin", label: "Admin" }, { value: "superadmin", label: "Super admin" }]} value={role || null} onChange={(value) => { setPage(1); setRole(value || ""); }} /><Select label="Status" clearable data={[{ value: "active", label: "Active" }, { value: "blocked", label: "Suspended" }]} value={status || null} onChange={(value) => { setPage(1); setStatus(value || ""); }} /></Group>
    {isError ? <ErrorAlert title="Accounts could not load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading accounts" minHeight={160} /> : rows.length ? <>
      <Table.ScrollContainer minWidth={760}><Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Account</Table.Th><Table.Th>Phone</Table.Th><Table.Th>Role</Table.Th><Table.Th>Status</Table.Th><Table.Th>Created</Table.Th><Table.Th>Account action</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{rows.map((user) => <Table.Tr key={user._id}><Table.Td><Text size="sm" fw={600}>{user.fullName}</Text><Text size="xs" c="dimmed">{user.email}</Text></Table.Td><Table.Td>{user.phone || "—"}</Table.Td><Table.Td>{user.role === "superadmin" ? <Badge color="violet" variant="light">Super admin</Badge> : <Select aria-label={`Role for ${user.email}`} size="xs" w={130} data={[{ value: "user", label: "Customer" }, { value: "admin", label: "Admin" }]} value={user.role} onChange={(value) => handleRole(user._id, value)} disabled={changingRole} />}</Table.Td><Table.Td><Badge color={user.status === "suspended" ? "red" : "teal"} variant="light">{user.status === "suspended" ? "Suspended" : "Active"}</Badge></Table.Td><Table.Td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-IN") : "—"}</Table.Td><Table.Td>{user.role === "superadmin" ? <Text size="xs" c="dimmed">Protected</Text> : <Button size="xs" variant="light" color={user.status === "suspended" ? "teal" : "red"} loading={changingStatus} onClick={() => handleStatus(user)}>{user.status === "suspended" ? "Activate" : "Suspend"}</Button>}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>
      {pages > 1 && <Pagination value={page} onChange={setPage} total={pages} size="sm" />}
    </> : <Text size="sm" c="dimmed" ta="center" py="lg">No accounts match these filters.</Text>}
    <Modal opened={adminModal} onClose={() => setAdminModal(false)} title="Create an admin account" centered><form onSubmit={form.handleSubmit}><Stack gap="md"><TextInput label="Full name" required maxLength={200} {...form.getFieldProps("fullName")} error={form.touched.fullName && form.errors.fullName} /><TextInput label="Email" type="email" required maxLength={254} {...form.getFieldProps("email")} error={form.touched.email && form.errors.email} /><TextInput label="Phone" maxLength={100} {...form.getFieldProps("phone")} /><PasswordInput label="Temporary password" required minLength={8} {...form.getFieldProps("password")} error={form.touched.password && form.errors.password} /><Group justify="flex-end"><Button type="button" variant="default" onClick={() => setAdminModal(false)}>Cancel</Button><Button type="submit" color="dark" loading={creating}>Create admin</Button></Group></Stack></form></Modal>
  </Stack></Paper>;
}

function PlatformWorkspacesPanel() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { currentData, isLoading, isError, refetch } = useGetPlatformWorkspacesQuery({ status, page, limit: 10 });
  const [updateStatus, { isLoading: updating }] = useUpdatePlatformWorkspaceStatusMutation();
  const workspaces = Array.isArray(currentData?.data) ? currentData.data : [];
  const pages = Math.max(1, Number(currentData?.pagination?.totalPages) || 1);
  const toggleStatus = async (workspace) => {
    const nextStatus = workspace.status === "active" ? "suspended" : "active";
    try { await updateStatus({ workspaceId: workspace._id, status: nextStatus, cacheArgs: { status, page, limit: 10 } }).unwrap(); toast.success(`Workspace ${nextStatus}.`); }
    catch (error) { toast.error(error?.data?.message || "Unable to update workspace status."); }
  };
  return <Paper withBorder radius="md" p="lg"><Stack gap="md"><Group justify="space-between"><Stack gap={3}><Title order={2} size="h3">Workspace management</Title><Text size="sm" c="dimmed">Review store owners and control workspace availability.</Text></Stack><Select aria-label="Filter workspaces by status" w={160} clearable placeholder="All statuses" data={[{ value: "active", label: "Active" }, { value: "suspended", label: "Suspended" }]} value={status || null} onChange={(value) => { setStatus(value || ""); setPage(1); }} /></Group>
    {isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading workspaces" minHeight={150} /> : workspaces.length ? <><Table.ScrollContainer minWidth={650}><Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Workspace</Table.Th><Table.Th>Owner</Table.Th><Table.Th>Created</Table.Th><Table.Th>Status</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{workspaces.map((workspace) => <Table.Tr key={workspace._id}><Table.Td><Text size="sm" fw={600}>{workspace.name}</Text><Text size="xs" c="dimmed">/{workspace.slug || "—"}</Text></Table.Td><Table.Td><Text size="sm">{workspace.owner?.fullName || "Unknown"}</Text><Text size="xs" c="dimmed">{workspace.owner?.email || ""}</Text></Table.Td><Table.Td>{workspace.createdAt ? new Date(workspace.createdAt).toLocaleDateString("en-IN") : "—"}</Table.Td><Table.Td><Badge color={workspace.status === "active" ? "teal" : "red"} variant="light">{workspace.status}</Badge></Table.Td><Table.Td><Button size="xs" variant="light" color={workspace.status === "active" ? "red" : "teal"} loading={updating} onClick={() => toggleStatus(workspace)}>{workspace.status === "active" ? "Suspend" : "Activate"}</Button></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>{pages > 1 && <Pagination value={page} onChange={setPage} total={pages} size="sm" />}</> : <Text ta="center" c="dimmed" py="lg">No workspaces found.</Text>}</Stack></Paper>;
}

function PlatformProductsPanel() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { currentData, isLoading, isError, refetch } = useGetPlatformProductsQuery({ status, page, limit: 10 });
  const [updateStatus, { isLoading: updating }] = useUpdatePlatformProductStatusMutation();
  const products = Array.isArray(currentData?.data) ? currentData.data : [];
  const pages = Math.max(1, Number(currentData?.pagination?.totalPages) || 1);
  const toggleStatus = async (product) => {
    try { await updateStatus({ productId: product._id, isActive: product.isActive === false, cacheArgs: { status, page, limit: 10 } }).unwrap(); toast.success(product.isActive === false ? "Product published." : "Product unpublished."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update product status."); }
  };
  return <Paper withBorder radius="md" p="lg"><Stack gap="md"><Group justify="space-between"><Stack gap={3}><Title order={2} size="h3">Platform products</Title><Text size="sm" c="dimmed">Review listings across workspaces and unpublish unsafe or unavailable products.</Text></Stack><Select aria-label="Filter products by status" w={160} clearable placeholder="All statuses" data={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} value={status || null} onChange={(value) => { setStatus(value || ""); setPage(1); }} /></Group>
    {isError ? <ErrorAlert title="Products could not load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading platform products" minHeight={150} /> : products.length ? <><Table.ScrollContainer minWidth={700}><Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Workspace</Table.Th><Table.Th>Price</Table.Th><Table.Th>Stock</Table.Th><Table.Th>Status</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{products.map((product) => <Table.Tr key={product._id}><Table.Td><Text size="sm" fw={600}>{product.name}</Text><Text size="xs" c="dimmed">{product.category || "Uncategorized"}</Text></Table.Td><Table.Td>{product.workspace?.name || "Unknown"}</Table.Td><Table.Td>₹{Number(product.price || 0).toLocaleString("en-IN")}</Table.Td><Table.Td>{product.stock ?? 0}</Table.Td><Table.Td><Badge color={product.isActive === false ? "gray" : "teal"} variant="light">{product.isActive === false ? "Inactive" : "Active"}</Badge></Table.Td><Table.Td><Button size="xs" variant="light" color={product.isActive === false ? "teal" : "red"} loading={updating} onClick={() => toggleStatus(product)}>{product.isActive === false ? "Publish" : "Unpublish"}</Button></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>{pages > 1 && <Pagination value={page} onChange={setPage} total={pages} size="sm" />}</> : <Text ta="center" c="dimmed" py="lg">No platform products found.</Text>}</Stack></Paper>;
}

function PlatformOrdersPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const { currentData, isLoading, isError, refetch } = useGetPlatformOrdersQuery({ page, limit: 10, status });
  const [updateStatus, { isLoading: updating }] = useUpdatePlatformOrderStatusMutation();
  const orders = Array.isArray(currentData?.data) ? currentData.data : [];
  const pages = Math.max(1, Number(currentData?.pagination?.totalPages) || 1);
  const changeStatus = async (order, nextStatus) => {
    if (!nextStatus || nextStatus === order.orderStatus) return;
    try { await updateStatus({ orderId: order._id, status: nextStatus, ...(nextStatus === "shipped" && order.trackingNumber ? { trackingNumber: order.trackingNumber } : {}), cacheArgs: { page, limit: 10, status } }).unwrap(); toast.success(`Order ${order.orderNumber} updated.`); }
    catch (error) { toast.error(error?.data?.message || "Unable to update order status."); }
  };
  return <Paper withBorder radius="md" p="lg"><Stack gap="md"><Group justify="space-between"><Stack gap={3}><Title order={2} size="h3">Platform orders</Title><Text size="sm" c="dimmed">Monitor customer orders across every workspace.</Text></Stack><Select aria-label="Filter orders by status" w={160} clearable placeholder="All statuses" data={["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]} value={status || null} onChange={(value) => { setStatus(value || ""); setPage(1); }} /></Group>
    {isError ? <ErrorAlert title="Orders could not load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading platform orders" minHeight={150} /> : orders.length ? <><Table.ScrollContainer minWidth={850}><Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Workspace</Table.Th><Table.Th>Total</Table.Th><Table.Th>Payment</Table.Th><Table.Th>Fulfilment</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{orders.map((order) => <Table.Tr key={order._id}><Table.Td><Text size="sm" fw={600}>{order.orderNumber}</Text><Text size="xs" c="dimmed">{order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN") : "—"}</Text></Table.Td><Table.Td><Text size="sm">{order.user?.fullName || order.shippingAddress?.fullName || "Customer"}</Text><Text size="xs" c="dimmed">{order.user?.email || ""}</Text></Table.Td><Table.Td>{order.workspace?.name || "—"}</Table.Td><Table.Td>₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</Table.Td><Table.Td><Badge color={order.paymentStatus === "paid" ? "teal" : "yellow"} variant="light">{order.paymentStatus}</Badge></Table.Td><Table.Td><Select aria-label={`Status for order ${order.orderNumber}`} size="xs" w={145} value={order.orderStatus} data={[{ value: "pending", label: "pending", disabled: true }, ...["confirmed", "processing", "shipped", "delivered", "cancelled"].map((value) => ({ value, label: value }))]} disabled={updating || ["delivered", "cancelled"].includes(order.orderStatus)} onChange={(value) => changeStatus(order, value)} /></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>{pages > 1 && <Pagination value={page} onChange={setPage} total={pages} size="sm" />}</> : <Text ta="center" c="dimmed" py="lg">No orders found.</Text>}</Stack></Paper>;
}

function PlatformPaymentsPanel() {
  const [status, setStatus] = useState("");
  const { currentData, isLoading, isError, refetch } = useGetPlatformPaymentsQuery({ status });
  const payments = Array.isArray(currentData?.data) ? currentData.data : [];
  return <Paper withBorder radius="md" p="lg"><Stack gap="md"><Group justify="space-between"><Stack gap={3}><Title order={2} size="h3">Platform payments</Title><Text size="sm" c="dimmed">Review payment records and their collection status.</Text></Stack><Select aria-label="Filter payments by status" w={160} clearable placeholder="All statuses" data={["pending", "success", "failed", "refunded"].map((value) => ({ value, label: value }))} value={status || null} onChange={(value) => setStatus(value || "")} /></Group>
    {isError ? <ErrorAlert title="Payments could not load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading platform payments" minHeight={150} /> : payments.length ? <Table.ScrollContainer minWidth={760}><Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Workspace</Table.Th><Table.Th>Method</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Status</Table.Th><Table.Th>Date</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{payments.map((payment) => <Table.Tr key={payment._id}><Table.Td>{payment.order?.orderNumber || "—"}</Table.Td><Table.Td>{payment.user?.fullName || payment.user?.email || "Customer"}</Table.Td><Table.Td>{payment.workspace?.name || "—"}</Table.Td><Table.Td>{payment.paymentMethod}</Table.Td><Table.Td>₹{Number(payment.amount || 0).toLocaleString("en-IN")}</Table.Td><Table.Td><Badge color={payment.paymentStatus === "success" || payment.paymentStatus === "paid" ? "teal" : payment.paymentStatus === "failed" ? "red" : "yellow"} variant="light">{payment.paymentStatus}</Badge></Table.Td><Table.Td>{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString("en-IN") : "—"}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer> : <Text ta="center" c="dimmed" py="lg">No payment records found.</Text>}</Stack></Paper>;
}

function PlatformReviewsPanel() {
  const [status, setStatus] = useState("");
  const { currentData, isLoading, isError, refetch } = useGetPlatformReviewsQuery({ status });
  const [updateStatus, { isLoading: updating }] = useUpdatePlatformReviewStatusMutation();
  const reviews = Array.isArray(currentData?.data) ? currentData.data : [];
  const moderate = async (reviewId, isApproved) => {
    try { await updateStatus({ reviewId, isApproved, cacheArgs: { status } }).unwrap(); toast.success(isApproved ? "Review approved." : "Review hidden."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update review moderation."); }
  };
  return <Paper withBorder radius="md" p="lg"><Stack gap="md"><Group justify="space-between"><Stack gap={3}><Title order={2} size="h3">Review moderation</Title><Text size="sm" c="dimmed">Approve or hide platform product reviews.</Text></Stack><Select aria-label="Filter reviews by moderation status" w={160} clearable placeholder="All reviews" data={[{ value: "approved", label: "Approved" }, { value: "pending", label: "Pending" }]} value={status || null} onChange={(value) => setStatus(value || "")} /></Group>
    {isError ? <ErrorAlert title="Reviews could not load" onRetry={refetch} /> : isLoading ? <LoadingState label="Loading platform reviews" minHeight={150} /> : reviews.length ? <Table.ScrollContainer minWidth={780}><Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Customer</Table.Th><Table.Th>Product</Table.Th><Table.Th>Workspace</Table.Th><Table.Th>Rating</Table.Th><Table.Th>Review</Table.Th><Table.Th>Moderation</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{reviews.map((review) => <Table.Tr key={review._id}><Table.Td>{review.user?.fullName || review.user?.email || "Customer"}</Table.Td><Table.Td>{review.product?.name || "Product"}</Table.Td><Table.Td>{review.workspace?.name || "—"}</Table.Td><Table.Td>{review.rating}/5</Table.Td><Table.Td><Text size="sm" lineClamp={2}>{review.comment || review.title}</Text></Table.Td><Table.Td><Group gap="xs"><Badge color={review.isApproved ? "teal" : "yellow"} variant="light">{review.isApproved ? "Approved" : "Pending"}</Badge><Button size="xs" variant="subtle" loading={updating} onClick={() => moderate(review._id, !review.isApproved)}>{review.isApproved ? "Hide" : "Approve"}</Button></Group></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer> : <Text ta="center" c="dimmed" py="lg">No reviews found.</Text>}</Stack></Paper>;
}

function GroupLine({ title, action }) {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
    <Title order={1} fw={500}>{title}</Title>{action}
  </div>;
}
