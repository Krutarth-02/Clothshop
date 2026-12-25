import { Badge, Button, Group, Paper, SimpleGrid, Text } from "@mantine/core";
import { AlertTriangle, Bell, Download, Package, PackageX, Star, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useGetNotificationsQuery } from "../../../redux/auth/notificationApi";
import { customerName, dateText, dateTimeText, deriveCustomers, downloadCsv, money, paymentColors, productStock, useWorkspaceData } from "./helpers";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, PartialNote, StatGrid, StatusBadge } from "./ui";

export function ProductAnalytics({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders", "products", "reviews"]);
  const map = new Map();
  for (const order of data.orders) {
    if (order.orderStatus === "cancelled") continue;
    for (const item of order.items || []) { const key = String(item.product?._id || item.product || item.productName); const row = map.get(key) || { _id: key, name: item.productName, units: 0, revenue: 0, orders: 0 }; row.units += Number(item.quantity) || 0; row.revenue += Number(item.subtotal) || (Number(item.price) || 0) * (Number(item.quantity) || 0); row.orders += 1; map.set(key, row); }
  }
  const ratings = new Map(); for (const review of data.reviews) { const key = String(review.product?._id || review.product); const entry = ratings.get(key) || { total: 0, count: 0 }; entry.total += Number(review.rating) || 0; entry.count += 1; ratings.set(key, entry); }
  const rows = [...map.values()].map((row) => { const rating = ratings.get(row._id); return { ...row, rating: rating ? rating.total / rating.count : 0, reviews: rating?.count || 0 }; });
  const unsold = data.products.filter((product) => !map.has(String(product._id)));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Analytics & Reports" title="Product Analytics" subtitle="Which products sell, earn the most and are rated best." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <StatGrid stats={[{ label: "Products sold", value: rows.length, note: "With at least one sale", tone: "blue", icon: Package }, { label: "Units sold", value: rows.reduce((s, r) => s + r.units, 0), tone: "sage", icon: TrendingUp }, { label: "No sales yet", value: unsold.length, note: "Consider promoting these", tone: "peach", icon: AlertTriangle }]} />
    <DataTable exportName="product-analytics" searchPlaceholder="Search products" rows={rows} columns={[
      { key: "name", label: "Product", value: (r) => r.name, sortable: true, render: (r) => <Text size="sm" fw={600}>{r.name}</Text> },
      { key: "units", label: "Units sold", value: (r) => r.units, sortable: true },
      { key: "orders", label: "Orders", value: (r) => r.orders, sortable: true },
      { key: "revenue", label: "Revenue", value: (r) => r.revenue, sortable: true, render: (r) => money(r.revenue) },
      { key: "rating", label: "Rating", value: (r) => (r.reviews ? r.rating.toFixed(1) : "—"), sortable: true, render: (r) => (r.reviews ? <Group gap={4}><Star size={13} fill="#f59f00" color="#f59f00" /><Text size="sm">{r.rating.toFixed(1)} ({r.reviews})</Text></Group> : <Text size="sm" c="dimmed">No reviews</Text>) },
    ]} />
    {unsold.length > 0 && <Panel title="Products with no sales"><DataTable exportName="unsold-products" searchPlaceholder="Search products" minWidth={420} rows={unsold} columns={[{ key: "name", label: "Product", value: (p) => p.name }, { key: "stock", label: "Stock", value: productStock }, { key: "price", label: "Price", value: (p) => Number(p.price) || 0, render: (p) => money(p.price) }]} /></Panel>}
  </ModuleBoundary>;
}

export function ExportReports({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders", "products", "payments", "reviews", "deliveries", "riders"]);
  const customers = deriveCustomers(data.orders);
  const reports = [
    { title: "Orders", rows: data.orders, name: "orders", columns: [{ label: "Order", value: (o) => o.orderNumber }, { label: "Date", value: (o) => o.createdAt }, { label: "Customer", value: customerName }, { label: "Items", value: (o) => (o.items || []).map((i) => `${i.productName} x${i.quantity}`).join("; ") }, { label: "Total", value: (o) => o.totalAmount }, { label: "Payment method", value: (o) => o.paymentMethod }, { label: "Payment status", value: (o) => o.paymentStatus }, { label: "Status", value: (o) => o.orderStatus }, { label: "City", value: (o) => o.shippingAddress?.city }] },
    { title: "Products", rows: data.products, name: "products", columns: [{ label: "Name", value: (p) => p.name }, { label: "Category", value: (p) => (typeof p.category === "object" ? p.category?.name : p.category) }, { label: "Price", value: (p) => p.price }, { label: "Stock", value: productStock }, { label: "Active", value: (p) => (p.isActive === false ? "No" : "Yes") }] },
    { title: "Customers", rows: customers, name: "customers", columns: [{ label: "Name", value: (c) => c.name }, { label: "Email", value: (c) => c.email }, { label: "Phone", value: (c) => c.phone }, { label: "Orders", value: (c) => c.count }, { label: "Total spent", value: (c) => c.spent }, { label: "Last order", value: (c) => c.latest }] },
    { title: "Payments", rows: data.payments, name: "payments", columns: [{ label: "Order", value: (p) => p.order?.orderNumber }, { label: "Customer", value: (p) => p.user?.fullName }, { label: "Method", value: (p) => p.paymentMethod }, { label: "Amount", value: (p) => p.amount }, { label: "Status", value: (p) => p.paymentStatus }, { label: "Date", value: (p) => p.createdAt }] },
    { title: "Reviews", rows: data.reviews, name: "reviews", columns: [{ label: "Customer", value: (r) => r.user?.fullName }, { label: "Product", value: (r) => r.product?.name }, { label: "Rating", value: (r) => r.rating }, { label: "Title", value: (r) => r.title }, { label: "Comment", value: (r) => r.comment }, { label: "Date", value: (r) => r.createdAt }] },
    { title: "Deliveries", rows: data.deliveries, name: "deliveries", columns: [{ label: "Delivery", value: (d) => d.deliveryNumber }, { label: "Order", value: (d) => d.orderId?.orderNumber }, { label: "Rider", value: (d) => d.assignedTo?.fullName }, { label: "Status", value: (d) => d.status }, { label: "City", value: (d) => d.deliveryAddress?.city }, { label: "Created", value: (d) => d.createdAt }] },
    { title: "Delivery staff", rows: data.riders, name: "delivery-staff", columns: [{ label: "Name", value: (r) => r.fullName }, { label: "Phone", value: (r) => r.phone }, { label: "Email", value: (r) => r.email }, { label: "Availability", value: (r) => r.availability }, { label: "Status", value: (r) => r.status }] },
  ];
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Analytics & Reports" title="Export Reports" subtitle="Download your store data as spreadsheets (CSV)." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
      {reports.map((report) => <Paper key={report.name} withBorder radius="lg" p="md" className="admin-panel">
        <Text fw={600}>{report.title}</Text><Text size="xs" c="dimmed" mb="md">{report.rows.length} {report.rows.length === 1 ? "row" : "rows"}</Text>
        <Button fullWidth variant="light" leftSection={<Download size={15} />} disabled={!report.rows.length} onClick={() => downloadCsv(report.name, report.columns.map((c, i) => ({ key: String(i), ...c })), report.rows)}>Download CSV</Button>
      </Paper>)}
    </SimpleGrid>
  </ModuleBoundary>;
}

// ---- Notification modules ----
function Feed({ workspace, types, empty }) {
  const query = useGetNotificationsQuery(workspace?._id, { skip: !workspace?._id });
  const rows = (query.currentData?.data || []).filter((n) => types.includes(n.type));
  return <DataTable exportName="notifications" searchPlaceholder="Search notifications" minWidth={560} rows={rows} empty={<Empty title={empty} detail="New ones will show up here as they arrive." />} columns={[
    { key: "title", label: "Notification", value: (n) => `${n.title} ${n.message}`, render: (n) => <div style={{ maxWidth: 440 }}><Group gap={6}><Text size="sm" fw={600}>{n.title}</Text>{!n.isRead && <Badge size="xs" color="violet">New</Badge>}</Group><Text size="xs" c="dimmed">{n.message}</Text></div> },
    { key: "date", label: "When", value: (n) => n.createdAt, sortable: true, render: (n) => dateTimeText(n.createdAt) },
  ]} />;
}

export function InventoryAlerts({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const alerts = data.products.filter((p) => productStock(p) <= 5).map((p) => ({ ...p, level: productStock(p) <= 0 ? "Out of stock" : "Low stock" }));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Notifications" title="Inventory Alerts" subtitle="Products that need restocking right now, plus stock notifications." actions={<Button component={Link} to="/admin/inventory" variant="light">Open inventory</Button>} />
    <StatGrid stats={[{ label: "Out of stock", value: alerts.filter((a) => a.level === "Out of stock").length, tone: "rose", icon: PackageX }, { label: "Low stock", value: alerts.filter((a) => a.level === "Low stock").length, note: "5 units or fewer", tone: "peach", icon: AlertTriangle }]} />
    <DataTable exportName="inventory-alerts" searchPlaceholder="Search products" minWidth={520} rows={alerts} empty={<Empty title="Stock levels look healthy" detail="No product is at 5 units or fewer." />} columns={[{ key: "name", label: "Product", value: (p) => p.name, sortable: true }, { key: "level", label: "Alert", value: (p) => p.level, render: (p) => <Badge variant="light" color={p.level === "Out of stock" ? "red" : "orange"}>{p.level}</Badge> }, { key: "stock", label: "Units left", value: productStock, sortable: true }]} />
    <Panel title="Stock notifications"><Feed workspace={workspace} types={["stock", "product"]} empty="No stock notifications" /></Panel>
  </ModuleBoundary>;
}

export function PaymentAlerts({ workspace }) {
  const data = useWorkspaceData(workspace, ["payments"]);
  const alerts = data.payments.filter((p) => ["failed", "pending"].includes(p.paymentStatus) && p.paymentMethod !== "COD");
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Notifications" title="Payment Alerts" subtitle="Online payments that failed or are still waiting, plus payment notifications." />
    <StatGrid stats={[{ label: "Failed", value: alerts.filter((p) => p.paymentStatus === "failed").length, tone: "rose", icon: AlertTriangle }, { label: "Pending", value: alerts.filter((p) => p.paymentStatus === "pending").length, tone: "peach", icon: Bell }]} />
    <DataTable exportName="payment-alerts" searchPlaceholder="Search payments" minWidth={620} rows={alerts} empty={<Empty title="No payment problems" detail="Every online payment has gone through." />} columns={[
      { key: "order", label: "Order", value: (p) => p.order?.orderNumber || "—" }, { key: "customer", label: "Customer", value: (p) => p.user?.fullName || "Customer" },
      { key: "amount", label: "Amount", value: (p) => Number(p.amount) || 0, sortable: true, render: (p) => money(p.amount) },
      { key: "status", label: "Status", value: (p) => p.paymentStatus, render: (p) => <StatusBadge value={p.paymentStatus} colors={paymentColors} /> },
      { key: "reason", label: "Reason", value: (p) => p.failureReason || "—" }, { key: "date", label: "Date", value: (p) => p.createdAt, sortable: true, render: (p) => dateText(p.createdAt) },
    ]} />
    <Panel title="Payment notifications"><Feed workspace={workspace} types={["payment"]} empty="No payment notifications" /></Panel>
  </ModuleBoundary>;
}

export function CustomerNotifications({ workspace }) {
  return <><ModuleHeader eyebrow="Notifications" title="Customer Notifications" subtitle="Notifications about customer accounts and activity." /><Feed workspace={workspace} types={["user"]} empty="No customer notifications" /></>;
}
export function SystemNotifications({ workspace }) {
  return <><ModuleHeader eyebrow="Notifications" title="System Notifications" subtitle="Platform, workspace and reminder notices." /><Feed workspace={workspace} types={["system", "workspace", "reminder"]} empty="No system notifications" /></>;
}

export function NotificationSettings() {
  return <>
    <ModuleHeader eyebrow="Notifications" title="Notification Settings" subtitle="How this panel tells you about new activity." />
    <Panel title="Alerts"><Text size="sm">When a new notification arrives, the unread badge on the bell updates and blinks briefly. There is no sound and no bell animation.</Text></Panel>
  </>;
}
