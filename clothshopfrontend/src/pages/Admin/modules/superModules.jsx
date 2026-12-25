import { createElement } from "react";
import { Alert, Anchor, Badge, Button, Group, Paper, SimpleGrid, Stack, Text } from "@mantine/core";
import { BarChart3, Brain, CheckCircle2, Cloud, CircleDollarSign, ExternalLink, RotateCcw, ShieldCheck, Store, TrendingUp, Users } from "lucide-react";
import toast from "react-hot-toast";
import ErrorAlert from "../../../components/common/ErrorAlert";
import LoadingState from "../../../components/common/Loader";
import { Link } from "react-router-dom";
import { useGetPlatformOrdersQuery, useGetPlatformPaymentsQuery, useGetPlatformProductsQuery, useGetPlatformReviewsQuery, useGetPlatformUsersQuery, useGetPlatformWorkspacesQuery, useGetSuperAdminSystemHealthQuery, useUpdatePlatformReviewStatusMutation, useUpdatePlatformWorkspaceStatusMutation } from "../../../redux/auth/superAdminApi";
import { dateText, downloadCsv, isPaid, money, titleCase } from "./helpers";
import { DataTable, Empty, ModuleHeader, Panel, StatGrid, StatusBadge } from "./ui";

const list = (response) => response?.data || response?.users || response?.products || response?.workspaces || [];
const Boundary = ({ queries, children }) => {
  const used = queries.filter(Boolean);
  if (used.some((q) => q.isLoading)) return <LoadingState label="Loading platform data" />;
  if (used.some((q) => q.isError)) return <ErrorAlert title="This data could not load" onRetry={() => used.forEach((q) => q.refetch?.())} />;
  return children;
};
const H = (props) => <ModuleHeader eyebrow={props.eyebrow || "Platform"} {...props} />;

export function AdminVerification() {
  const query = useGetPlatformUsersQuery({ role: "admin", page: 1, limit: 100 });
  const admins = list(query.currentData);
  return <Boundary queries={[query]}>
    <H eyebrow="Admin Management" title="Admin Verification" subtitle="Which store admins have verified their account." />
    <StatGrid stats={[{ label: "Admins", value: admins.length, tone: "blue", icon: Users }, { label: "Verified", value: admins.filter((a) => a.isOtpVerified).length, tone: "sage", icon: ShieldCheck }, { label: "Not verified", value: admins.filter((a) => !a.isOtpVerified).length, tone: "peach", icon: CheckCircle2 }]} />
    <DataTable exportName="admin-verification" searchPlaceholder="Search admins" rows={admins} columns={[
      { key: "name", label: "Admin", value: (a) => a.fullName, sortable: true, render: (a) => <div><Text size="sm" fw={600}>{a.fullName}</Text><Text size="xs" c="dimmed">{a.email}</Text></div> },
      { key: "verified", label: "Verification", value: (a) => (a.isOtpVerified ? "Verified" : "Not verified"), render: (a) => <Badge variant="light" color={a.isOtpVerified ? "teal" : "yellow"}>{a.isOtpVerified ? "Verified" : "Not verified"}</Badge> },
      { key: "status", label: "Account", value: (a) => a.status, render: (a) => <StatusBadge value={a.status} colors={{ active: "teal", suspended: "red" }} /> },
      { key: "joined", label: "Joined", value: (a) => a.createdAt, sortable: true, render: (a) => dateText(a.createdAt) },
      { key: "login", label: "Last sign-in", value: (a) => a.lastLoginAt || "", sortable: true, render: (a) => dateText(a.lastLoginAt) },
    ]} />
  </Boundary>;
}

export function WorkspaceStoreDetails() {
  const query = useGetPlatformWorkspacesQuery({ page: 1, limit: 100, status: "" });
  const rows = list(query.currentData);
  return <Boundary queries={[query]}>
    <H eyebrow="Workspace Management" title="Store Details" subtitle="Every store on the platform and who runs it." />
    <StatGrid stats={[{ label: "Stores", value: query.currentData?.pagination?.total ?? rows.length, tone: "blue", icon: Store }, { label: "Active", value: rows.filter((w) => w.status === "active").length, tone: "sage", icon: CheckCircle2 }, { label: "Suspended", value: rows.filter((w) => w.status === "suspended").length, tone: "rose", icon: ShieldCheck }]} />
    <DataTable exportName="stores" searchPlaceholder="Search stores" rows={rows} columns={[
      { key: "name", label: "Store", value: (w) => w.name, sortable: true, render: (w) => <div><Text size="sm" fw={600}>{w.name}</Text><Text size="xs" c="dimmed">{w.slug}</Text></div> },
      { key: "owner", label: "Owner", value: (w) => w.owner?.fullName || w.owner?.email || "—", sortable: true },
      { key: "email", label: "Owner email", value: (w) => w.owner?.email || "—" },
      { key: "status", label: "Status", value: (w) => w.status, render: (w) => <StatusBadge value={w.status} colors={{ active: "teal", suspended: "red" }} /> },
      { key: "created", label: "Created", value: (w) => w.createdAt, sortable: true, render: (w) => dateText(w.createdAt) },
    ]} />
  </Boundary>;
}

export function WorkspaceApprovals() {
  const query = useGetPlatformWorkspacesQuery({ page: 1, limit: 100, status: "suspended" });
  const [update, { isLoading }] = useUpdatePlatformWorkspaceStatusMutation();
  const rows = list(query.currentData);
  const approve = async (workspace) => {
    try { await update({ workspaceId: workspace._id, status: "active", cacheArgs: { status: "suspended", page: 1, limit: 100 } }).unwrap(); toast.success(`${workspace.name} is active again.`); }
    catch (error) { toast.error(error?.data?.message || "Could not update this workspace."); }
  };
  return <Boundary queries={[query]}>
    <H eyebrow="Workspace Management" title="Approvals" subtitle="Suspended stores waiting to be reinstated." />
    <DataTable searchPlaceholder="Search stores" rows={rows} empty={<Empty title="Nothing waiting" detail="No stores are suspended right now." />} columns={[
      { key: "name", label: "Store", value: (w) => w.name, render: (w) => <div><Text size="sm" fw={600}>{w.name}</Text><Text size="xs" c="dimmed">{w.slug}</Text></div> },
      { key: "owner", label: "Owner", value: (w) => w.owner?.fullName || w.owner?.email || "—" },
      { key: "created", label: "Created", value: (w) => w.createdAt, render: (w) => dateText(w.createdAt) },
      { key: "act", label: "", value: () => "", render: (w) => <Button size="xs" variant="light" color="teal" loading={isLoading} onClick={() => approve(w)}>Reinstate</Button> },
    ]} />
  </Boundary>;
}

export function ProductCategories() {
  const query = useGetPlatformProductsQuery({ page: 1, limit: 100, status: "" });
  const products = list(query.currentData);
  const map = new Map();
  for (const p of products) { const name = (typeof p.category === "object" ? p.category?.name : p.category) || "Uncategorised"; const row = map.get(name) || { _id: name, name, count: 0, active: 0, stores: new Set() }; row.count += 1; row.active += p.isActive === false ? 0 : 1; row.stores.add(String(p.workspace?._id || p.workspace)); map.set(name, row); }
  const rows = [...map.values()].map((r) => ({ ...r, stores: r.stores.size }));
  return <Boundary queries={[query]}>
    <H eyebrow="Product Management" title="Categories" subtitle="Product categories in use across the platform." />
    <DataTable exportName="platform-categories" searchPlaceholder="Search categories" rows={rows} minWidth={520} columns={[{ key: "name", label: "Category", value: (r) => r.name, sortable: true }, { key: "count", label: "Products", value: (r) => r.count, sortable: true }, { key: "active", label: "Active", value: (r) => r.active, sortable: true }, { key: "stores", label: "Stores", value: (r) => r.stores, sortable: true }]} />
  </Boundary>;
}

export function PlatformRefunds() {
  const query = useGetPlatformPaymentsQuery({ status: "refunded" });
  const rows = list(query.currentData);
  return <Boundary queries={[query]}>
    <H eyebrow="Payment & Transactions" title="Refunds" subtitle="Payments refunded to customers across all stores." />
    <StatGrid stats={[{ label: "Refunds", value: rows.length, tone: "rose", icon: RotateCcw }, { label: "Amount refunded", value: money(rows.reduce((s, p) => s + (Number(p.refundedAmount || p.amount) || 0), 0)), tone: "peach", icon: CircleDollarSign }]} />
    <DataTable exportName="platform-refunds" searchPlaceholder="Search refunds" rows={rows} minWidth={680} columns={[
      { key: "order", label: "Order", value: (p) => p.order?.orderNumber || "—" }, { key: "customer", label: "Customer", value: (p) => p.user?.fullName || "Customer" },
      { key: "store", label: "Store", value: (p) => p.workspace?.name || "—" }, { key: "method", label: "Method", value: (p) => p.paymentMethod },
      { key: "amount", label: "Refunded", value: (p) => Number(p.refundedAmount || p.amount) || 0, sortable: true, render: (p) => money(p.refundedAmount || p.amount) },
      { key: "date", label: "Date", value: (p) => p.refundedAt || p.updatedAt, sortable: true, render: (p) => dateText(p.refundedAt || p.updatedAt) },
    ]} />
  </Boundary>;
}

const monthSlots = (count = 6) => Array.from({ length: count }, (_, index) => { const day = new Date(); day.setDate(1); day.setHours(0, 0, 0, 0); day.setMonth(day.getMonth() - (count - 1 - index)); return { _id: day.toISOString(), day, label: day.toLocaleDateString("en-IN", { month: "short", year: "numeric" }) }; });
const inMonth = (slot, value) => { const time = Date.parse(value); return time >= slot.day.getTime() && time < new Date(slot.day.getFullYear(), slot.day.getMonth() + 1, 1).getTime(); };

export function PlatformRevenue() {
  const query = useGetPlatformPaymentsQuery({ status: "" });
  const payments = list(query.currentData);
  const rows = monthSlots().map((slot) => { const mine = payments.filter((p) => inMonth(slot, p.paidAt || p.createdAt)); return { ...slot, payments: mine.length, revenue: mine.filter((p) => isPaid(p.paymentStatus)).reduce((s, p) => s + (Number(p.amount) || 0), 0), refunds: mine.reduce((s, p) => s + (Number(p.refundedAmount) || 0), 0) }; });
  return <Boundary queries={[query]}>
    <H eyebrow="Revenue & Analytics" title="Revenue" subtitle="Money collected across every store, month by month." />
    <StatGrid stats={[{ label: "Revenue (6 mo)", value: money(rows.reduce((s, r) => s + r.revenue, 0)), tone: "sage", icon: CircleDollarSign }, { label: "Refunds", value: money(rows.reduce((s, r) => s + r.refunds, 0)), tone: "rose", icon: RotateCcw }, { label: "Payments", value: payments.length, tone: "blue", icon: BarChart3 }]} />
    <DataTable exportName="platform-revenue" searchPlaceholder="Search months" rows={rows} pageSize={12} minWidth={520} columns={[{ key: "label", label: "Month", value: (r) => r.label }, { key: "payments", label: "Payments", value: (r) => r.payments }, { key: "revenue", label: "Revenue", value: (r) => r.revenue, render: (r) => money(r.revenue) }, { key: "refunds", label: "Refunds", value: (r) => r.refunds, render: (r) => money(r.refunds) }, { key: "net", label: "Net", value: (r) => r.revenue - r.refunds, render: (r) => <Badge variant="light" color={r.revenue - r.refunds >= 0 ? "teal" : "red"}>{money(r.revenue - r.refunds)}</Badge> }]} />
  </Boundary>;
}

export function PlatformGrowth() {
  const users = useGetPlatformUsersQuery({ page: 1, limit: 100 });
  const workspaces = useGetPlatformWorkspacesQuery({ page: 1, limit: 100, status: "" });
  const people = list(users.currentData); const stores = list(workspaces.currentData);
  const rows = monthSlots().map((slot) => ({ ...slot, users: people.filter((u) => inMonth(slot, u.createdAt)).length, stores: stores.filter((w) => inMonth(slot, w.createdAt)).length }));
  return <Boundary queries={[users, workspaces]}>
    <H eyebrow="Revenue & Analytics" title="Growth" subtitle="New sign-ups and new stores per month." />
    <StatGrid stats={[{ label: "Total accounts", value: users.currentData?.pagination?.total ?? people.length, tone: "blue", icon: Users }, { label: "Total stores", value: workspaces.currentData?.pagination?.total ?? stores.length, tone: "sage", icon: Store }, { label: "New this month", value: rows.at(-1).users, note: "Accounts", tone: "peach", icon: TrendingUp }]} />
    <DataTable exportName="platform-growth" searchPlaceholder="Search months" rows={rows} pageSize={12} minWidth={420} columns={[{ key: "label", label: "Month", value: (r) => r.label }, { key: "users", label: "New accounts", value: (r) => r.users }, { key: "stores", label: "New stores", value: (r) => r.stores }]} />
  </Boundary>;
}

export function ReviewModeration() {
  const query = useGetPlatformReviewsQuery({ status: "pending" });
  const [update, { isLoading }] = useUpdatePlatformReviewStatusMutation();
  const rows = list(query.currentData);
  const moderate = async (review, isApproved) => {
    try { await update({ reviewId: review._id, isApproved, cacheArgs: { status: "pending" } }).unwrap(); toast.success(isApproved ? "Review approved." : "Review hidden."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update this review."); }
  };
  return <Boundary queries={[query]}>
    <H eyebrow="Reviews & Moderation" title="Moderation" subtitle="Reviews waiting for approval." />
    <DataTable searchPlaceholder="Search reviews" rows={rows} minWidth={760} empty={<Empty title="Queue is empty" detail="No reviews are waiting for moderation." />} columns={[
      { key: "customer", label: "Customer", value: (r) => r.user?.fullName || "Customer" }, { key: "product", label: "Product", value: (r) => r.product?.name || "—" }, { key: "rating", label: "Rating", value: (r) => Number(r.rating) || 0, sortable: true },
      { key: "review", label: "Review", value: (r) => [r.title, r.comment].filter(Boolean).join(" — "), render: (r) => <div style={{ maxWidth: 360 }}><Text size="sm" fw={600}>{r.title}</Text><Text size="xs" c="dimmed" lineClamp={2}>{r.comment}</Text></div> },
      { key: "act", label: "", value: () => "", render: (r) => <Group gap={6} wrap="nowrap"><Button size="xs" variant="light" color="teal" loading={isLoading} onClick={() => moderate(r, true)}>Approve</Button><Button size="xs" variant="subtle" color="red" onClick={() => moderate(r, false)}>Hide</Button></Group> },
    ]} />
  </Boundary>;
}

function Exports({ title, subtitle }) {
  const users = useGetPlatformUsersQuery({ page: 1, limit: 100 });
  const workspaces = useGetPlatformWorkspacesQuery({ page: 1, limit: 100, status: "" });
  const products = useGetPlatformProductsQuery({ page: 1, limit: 100, status: "" });
  const orders = useGetPlatformOrdersQuery({ page: 1, limit: 100, status: "" });
  const payments = useGetPlatformPaymentsQuery({ status: "" });
  const reviews = useGetPlatformReviewsQuery({ status: "" });
  const reports = [
    { title: "Users", name: "users", rows: list(users.currentData), columns: [{ label: "Name", value: (u) => u.fullName }, { label: "Email", value: (u) => u.email }, { label: "Role", value: (u) => u.role }, { label: "Status", value: (u) => u.status }, { label: "Joined", value: (u) => u.createdAt }] },
    { title: "Stores", name: "stores", rows: list(workspaces.currentData), columns: [{ label: "Name", value: (w) => w.name }, { label: "Address", value: (w) => w.slug }, { label: "Owner", value: (w) => w.owner?.fullName }, { label: "Status", value: (w) => w.status }, { label: "Created", value: (w) => w.createdAt }] },
    { title: "Products", name: "products", rows: list(products.currentData), columns: [{ label: "Name", value: (p) => p.name }, { label: "Category", value: (p) => (typeof p.category === "object" ? p.category?.name : p.category) }, { label: "Price", value: (p) => p.price }, { label: "Stock", value: (p) => p.stock }, { label: "Active", value: (p) => (p.isActive === false ? "No" : "Yes") }] },
    { title: "Orders", name: "orders", rows: list(orders.currentData), columns: [{ label: "Order", value: (o) => o.orderNumber }, { label: "Store", value: (o) => o.workspace?.name }, { label: "Total", value: (o) => o.totalAmount }, { label: "Payment", value: (o) => o.paymentStatus }, { label: "Status", value: (o) => o.orderStatus }, { label: "Date", value: (o) => o.createdAt }] },
    { title: "Payments", name: "payments", rows: list(payments.currentData), columns: [{ label: "Order", value: (p) => p.order?.orderNumber }, { label: "Method", value: (p) => p.paymentMethod }, { label: "Amount", value: (p) => p.amount }, { label: "Status", value: (p) => p.paymentStatus }, { label: "Date", value: (p) => p.createdAt }] },
    { title: "Reviews", name: "reviews", rows: list(reviews.currentData), columns: [{ label: "Customer", value: (r) => r.user?.fullName }, { label: "Product", value: (r) => r.product?.name }, { label: "Rating", value: (r) => r.rating }, { label: "Approved", value: (r) => (r.isApproved ? "Yes" : "No") }, { label: "Date", value: (r) => r.createdAt }] },
  ];
  return <Boundary queries={[users, workspaces, products, orders, payments, reviews]}>
    <H eyebrow="Reports & Exports" title={title} subtitle={subtitle} />
    <Text size="xs" c="dimmed" mb="sm">Each file holds up to the latest 100 records of that type.</Text>
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">{reports.map((r) => <Paper key={r.name} withBorder radius="lg" p="md" className="admin-panel"><Text fw={600}>{r.title}</Text><Text size="xs" c="dimmed" mb="md">{r.rows.length} rows</Text><Button fullWidth variant="light" disabled={!r.rows.length} onClick={() => downloadCsv(`platform-${r.name}`, r.columns.map((c, i) => ({ key: String(i), ...c })), r.rows)}>Download CSV</Button></Paper>)}</SimpleGrid>
  </Boundary>;
}
export const PlatformReports = () => <Exports title="Platform Reports" subtitle="Download platform-wide data as spreadsheets." />;
export const CsvExports = () => <Exports title="CSV Exports" subtitle="Download platform-wide data as spreadsheets." />;

// Provider credit balances live behind secret API keys, so they can't be read from the browser. This page links to
// each provider's own dashboard and says so plainly, rather than showing made-up numbers.
function ProviderCredits() {
  const providers = [
    { name: "OpenAI (AI assistants)", icon: Brain, text: "Token usage and remaining credit for the AI shopping and admin assistants.", href: "https://platform.openai.com/usage", label: "Open OpenAI usage" },
    { name: "Cloudinary (images)", icon: Cloud, text: "Storage, bandwidth and credit usage for uploaded product images.", href: "https://console.cloudinary.com/", label: "Open Cloudinary console" },
  ];
  return <>
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" mb="md">{providers.map(({ name, icon, text, href, label }) => <Paper key={name} withBorder radius="lg" p="lg" className="admin-panel"><Group gap="sm" mb="xs">{createElement(icon, { size: 20, "aria-hidden": true })}<Text fw={600}>{name}</Text></Group><Text size="sm" c="dimmed" mb="md">{text}</Text><Button component="a" href={href} target="_blank" rel="noreferrer noopener" variant="light" rightSection={<ExternalLink size={14} />}>{label}</Button></Paper>)}</SimpleGrid>
    <Alert color="blue" variant="light" title="Live credit numbers need a small backend endpoint">Reading OpenAI and Cloudinary balances requires their secret API keys, which must stay on the server. Until a read-only endpoint exists in the backend, use the links above for exact figures.</Alert>
  </>;
}
export const AiCreditUsage = () => <><H eyebrow="AI Credit Management" title="Usage" subtitle="AI and image-storage credits used by the platform." /><ProviderCredits /></>;

export function IntegrationsApi() {
  const query = useGetSuperAdminSystemHealthQuery();
  const services = query.currentData?.data?.services || {};
  const rows = [["database", "MongoDB database"], ["redis", "Redis cache"], ["elasticsearch", "Elasticsearch search"], ["socket", "Live notifications (Socket.IO)"]].map(([key, name]) => ({ _id: key, name, status: services[key]?.status || "unknown", detail: key === "socket" ? `${services.socket?.connectedClients ?? 0} connected clients` : "" }));
  return <Boundary queries={[query]}>
    <H eyebrow="System Management" title="Integrations & API Management" subtitle="Connected services and third-party providers." />
    <Panel title="Connected services" subtitle="Live status from the platform health check."><DataTable searchPlaceholder="Search services" rows={rows} minWidth={460} columns={[{ key: "name", label: "Service", value: (r) => r.name }, { key: "status", label: "Status", value: (r) => r.status, render: (r) => <Badge variant="light" color={r.status === "healthy" ? "teal" : "red"}>{titleCase(r.status)}</Badge> }, { key: "detail", label: "Details", value: (r) => r.detail || "—" }]} /></Panel>
    <Panel title="Third-party credits"><ProviderCredits /></Panel>
    <Text size="xs" c="dimmed">Full status history is on <Anchor component={Link} to="/superadmin/system" size="xs">System health</Anchor>.</Text>
  </Boundary>;
}

