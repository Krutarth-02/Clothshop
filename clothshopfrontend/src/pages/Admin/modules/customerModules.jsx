import { useState } from "react";
import { Badge, Group, Rating, Select, Stack, Text } from "@mantine/core";
import { Repeat, Star, UserPlus, Users, Crown } from "lucide-react";
import { dateText, deriveCustomers, money, orderColors, paymentColors, useWorkspaceData } from "./helpers";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, PartialNote, StatGrid, StatusBadge } from "./ui";

const HIGH_VALUE = 10000;
const segmentOf = (customer) => (customer.spent >= HIGH_VALUE ? "High value" : customer.count >= 4 ? "Loyal" : customer.count >= 2 ? "Repeat" : "New");
const segmentColor = { "High value": "violet", Loyal: "teal", Repeat: "blue", New: "gray" };

export function CustomerSegmentation({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  const customers = deriveCustomers(data.orders).map((c) => ({ ...c, _id: c.key, segment: segmentOf(c) }));
  const count = (name) => customers.filter((c) => c.segment === name).length;
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Customer Management" title="Customer Segmentation" subtitle={`Customers grouped by behaviour. High value = spent ${money(HIGH_VALUE)}+, Loyal = 4+ orders, Repeat = 2–3 orders, New = 1 order.`} />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <StatGrid stats={[{ label: "New", value: count("New"), note: "First order", tone: "blue", icon: UserPlus }, { label: "Repeat", value: count("Repeat"), note: "2–3 orders", tone: "sage", icon: Repeat }, { label: "Loyal", value: count("Loyal"), note: "4+ orders", tone: "peach", icon: Users }, { label: "High value", value: count("High value"), note: `${money(HIGH_VALUE)}+ spent`, tone: "rose", icon: Crown }]} />
    <DataTable exportName="customer-segments" searchPlaceholder="Search customers" rows={customers} columns={[
      { key: "name", label: "Customer", value: (c) => c.name, sortable: true, render: (c) => <div><Text size="sm" fw={600}>{c.name}</Text><Text size="xs" c="dimmed">{c.email || c.phone}</Text></div> },
      { key: "segment", label: "Segment", value: (c) => c.segment, sortable: true, render: (c) => <Badge variant="light" color={segmentColor[c.segment]} size="sm">{c.segment}</Badge> },
      { key: "orders", label: "Orders", value: (c) => c.count, sortable: true },
      { key: "spent", label: "Spent", value: (c) => c.spent, sortable: true, render: (c) => money(c.spent) },
      { key: "latest", label: "Last order", value: (c) => c.latest, sortable: true, render: (c) => dateText(c.latest) },
    ]} />
  </ModuleBoundary>;
}

// One customer picker shared by Details, Addresses and Purchase History.
export function CustomerExplorer({ workspace, mode }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  const customers = deriveCustomers(data.orders);
  const [picked, setPicked] = useState(null);
  const customer = customers.find((c) => c.key === picked) || customers[0];
  const titles = { details: ["Customer Details", "Contact details, spending and recent orders."], addresses: ["Customer Addresses", "Delivery addresses each customer has used."], history: ["Customer Purchase History", "Every order a customer has placed."] };
  const [title, subtitle] = titles[mode];
  const orderRows = (customer?.orders || []).map((o) => ({ ...o }));
  const orderColumns = [
    { key: "order", label: "Order", value: (o) => o.orderNumber, render: (o) => <Text size="sm" fw={600}>{o.orderNumber}</Text> },
    { key: "date", label: "Date", value: (o) => o.createdAt, sortable: true, render: (o) => dateText(o.createdAt) },
    { key: "items", label: "Items", value: (o) => (o.items || []).map((i) => `${i.productName} ×${i.quantity}`).join("; ") },
    { key: "total", label: "Total", value: (o) => Number(o.totalAmount) || 0, sortable: true, render: (o) => money(o.totalAmount) },
    { key: "payment", label: "Payment", value: (o) => o.paymentStatus, render: (o) => <StatusBadge value={o.paymentStatus} colors={paymentColors} /> },
    { key: "status", label: "Status", value: (o) => o.orderStatus, render: (o) => <StatusBadge value={o.orderStatus} colors={orderColors} /> },
  ];
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Customer Management" title={title} subtitle={subtitle} />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    {!customer ? <Empty title="No customers yet" detail="Customers appear after their first order." /> : <>
      <Select label="Customer" searchable data={customers.map((c) => ({ value: c.key, label: `${c.name}${c.email ? ` · ${c.email}` : ""}` }))} value={customer.key} onChange={setPicked} w={{ base: "100%", sm: 420 }} mb="md" allowDeselect={false} />
      <StatGrid stats={[{ label: "Orders", value: customer.count, tone: "blue", icon: Users }, { label: "Total spent", value: money(customer.spent), note: "Excludes cancelled", tone: "sage", icon: Crown }, { label: "Last order", value: dateText(customer.latest), tone: "peach", icon: Repeat }, { label: "Segment", value: segmentOf(customer), tone: "rose", icon: Star }]} />
      {mode === "details" && <Panel title={customer.name} subtitle={[customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details"}><Text size="sm" c="dimmed">Most recent orders are listed below.</Text></Panel>}
      {mode === "addresses" ? <Panel title="Addresses">{customer.addresses.length ? <Stack gap="sm">{customer.addresses.map((a, i) => <Group key={i} justify="space-between" align="flex-start" wrap="nowrap" p="sm" style={{ border: "1px solid var(--mantine-color-default-border)", borderRadius: 10 }}><div><Text size="sm" fw={600}>{a.fullName}</Text><Text size="sm">{a.addressLine}</Text><Text size="sm" c="dimmed">{[a.city, a.state, a.pincode, a.country].filter(Boolean).join(", ")}</Text></div><Text size="sm" c="dimmed">{a.phone}</Text></Group>)}</Stack> : <Empty title="No addresses on file" />}</Panel>
        : <DataTable columns={orderColumns} rows={orderRows} exportName={`${customer.name}-orders`} searchPlaceholder="Search this customer's orders" pageSize={mode === "history" ? 10 : 5} minWidth={760} />}
    </>}
  </ModuleBoundary>;
}
export const CustomerDetails = ({ workspace }) => <CustomerExplorer workspace={workspace} mode="details" />;
export const CustomerAddresses = ({ workspace }) => <CustomerExplorer workspace={workspace} mode="addresses" />;
export const CustomerPurchaseHistory = ({ workspace }) => <CustomerExplorer workspace={workspace} mode="history" />;

export function CustomerFeedback({ workspace }) {
  const data = useWorkspaceData(workspace, ["reviews"]);
  const average = data.reviews.length ? data.reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / data.reviews.length : 0;
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Customer Management" title="Customer Feedback" subtitle="What customers say about your products." />
    <StatGrid stats={[{ label: "Reviews", value: data.reviews.length, tone: "blue", icon: Star }, { label: "Average rating", value: average ? average.toFixed(1) : "—", note: "Out of 5", tone: "peach", icon: Star }, { label: "Verified purchases", value: data.reviews.filter((r) => r.isVerifiedPurchase).length, tone: "sage", icon: Users }]} />
    <DataTable exportName="customer-feedback" searchPlaceholder="Search feedback" rows={data.reviews} columns={[
      { key: "customer", label: "Customer", value: (r) => r.user?.fullName || "Customer", sortable: true },
      { key: "product", label: "Product", value: (r) => r.product?.name || "—", sortable: true },
      { key: "rating", label: "Rating", value: (r) => Number(r.rating) || 0, sortable: true, render: (r) => <Rating value={Number(r.rating) || 0} readOnly size="xs" /> },
      { key: "comment", label: "Feedback", value: (r) => [r.title, r.comment].filter(Boolean).join(" — "), render: (r) => <div style={{ maxWidth: 360 }}><Text size="sm" fw={600}>{r.title}</Text><Text size="xs" c="dimmed" lineClamp={2}>{r.comment}</Text></div> },
      { key: "date", label: "Date", value: (r) => r.createdAt, sortable: true, render: (r) => dateText(r.createdAt) },
    ]} />
  </ModuleBoundary>;
}

export function CustomerAnalytics({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  const customers = deriveCustomers(data.orders);
  const repeat = customers.filter((c) => c.count > 1).length;
  const cities = new Map(); for (const order of data.orders) { const city = order.shippingAddress?.city || "Unknown"; const entry = cities.get(city) || { _id: city, city, orders: 0, customers: new Set() }; entry.orders += 1; entry.customers.add(order.user?._id || order._id); cities.set(city, entry); }
  const cityRows = [...cities.values()].map((c) => ({ ...c, customers: c.customers.size }));
  const top = [...customers].sort((a, b) => b.spent - a.spent).slice(0, 10).map((c) => ({ ...c, _id: c.key }));
  const average = customers.length ? customers.reduce((sum, c) => sum + c.spent, 0) / customers.length : 0;
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Analytics & Reports" title="Customer Analytics" subtitle="Who buys from you, how often, and from where." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <StatGrid stats={[{ label: "Customers", value: customers.length, tone: "blue", icon: Users }, { label: "Repeat buyers", value: `${customers.length ? Math.round((repeat / customers.length) * 100) : 0}%`, note: `${repeat} customers`, tone: "sage", icon: Repeat }, { label: "Avg. spend", value: money(average), note: "Per customer", tone: "peach", icon: Crown }]} />
    <Panel title="Top customers by spend"><DataTable exportName="top-customers" searchPlaceholder="Search customers" rows={top} columns={[{ key: "name", label: "Customer", value: (c) => c.name }, { key: "orders", label: "Orders", value: (c) => c.count, sortable: true }, { key: "spent", label: "Spent", value: (c) => c.spent, sortable: true, render: (c) => money(c.spent) }]} minWidth={420} /></Panel>
    <Panel title="Orders by city"><DataTable exportName="orders-by-city" searchPlaceholder="Search cities" rows={cityRows} columns={[{ key: "city", label: "City", value: (c) => c.city, sortable: true }, { key: "orders", label: "Orders", value: (c) => c.orders, sortable: true }, { key: "customers", label: "Customers", value: (c) => c.customers, sortable: true }]} minWidth={420} /></Panel>
  </ModuleBoundary>;
}


