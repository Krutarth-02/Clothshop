import { useState } from "react";
import { Badge, Button, Group, Modal, Progress, Select, Stack, Table, Text, Timeline } from "@mantine/core";
import { CheckCircle2, CircleDollarSign, FileText, PackageCheck, Printer, ShoppingBag, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { customerName, dateText, dateTimeText, deliveryColors, isPaid, money, orderColors, paymentColors, titleCase, useWorkspaceData } from "./helpers";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, PartialNote, StatGrid, StatusBadge } from "./ui";

const orderIdOf = (delivery) => String(delivery.orderId?._id || delivery.orderId || "");

export function ReadyForDispatch({ workspace }) {
  const data = useWorkspaceData(workspace, ["deliveries", "orders"]);
  const waiting = data.deliveries.filter((d) => ["assigned", "accepted", "pickup_started"].includes(d.status));
  const unassigned = data.orders.filter((order) => ["confirmed", "processing"].includes(order.orderStatus) && !data.deliveries.some((d) => orderIdOf(d) === String(order._id) && d.assignedTo));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Order Management" title="Ready for Dispatch" subtitle="Orders packed and waiting for pickup, and orders still waiting for a rider." actions={<Button component={Link} to="/admin/orders?status=processing" variant="light">Open orders</Button>} />
    <StatGrid stats={[{ label: "Waiting for pickup", value: waiting.length, note: "Rider assigned", tone: "blue", icon: PackageCheck }, { label: "Needs a rider", value: unassigned.length, note: "Confirmed or processing", tone: "peach", icon: ShoppingBag }]} />
    <Panel title="Rider assigned, waiting for pickup">
      <DataTable exportName="ready-for-dispatch" searchPlaceholder="Search deliveries" rows={waiting} columns={[
        { key: "order", label: "Order", value: (d) => d.orderId?.orderNumber || d.deliveryNumber, render: (d) => <Text size="sm" fw={600}>{d.orderId?.orderNumber || d.deliveryNumber}</Text> },
        { key: "customer", label: "Deliver to", value: (d) => `${d.deliveryAddress?.name || "Customer"}, ${d.deliveryAddress?.city || ""}` },
        { key: "rider", label: "Rider", value: (d) => d.assignedTo?.fullName || "—" },
        { key: "status", label: "Status", value: (d) => d.status, render: (d) => <StatusBadge value={d.status} colors={deliveryColors} /> },
        { key: "assigned", label: "Assigned", value: (d) => d.assignedAt || d.createdAt, render: (d) => dateTimeText(d.assignedAt || d.createdAt) },
      ]} />
    </Panel>
    <Panel title="Waiting for a rider" subtitle="Assign a rider from the Orders page.">
      <DataTable exportName="orders-needing-rider" searchPlaceholder="Search orders" rows={unassigned} columns={[
        { key: "order", label: "Order", value: (o) => o.orderNumber, render: (o) => <Text size="sm" fw={600}>{o.orderNumber}</Text> },
        { key: "customer", label: "Customer", value: customerName },
        { key: "city", label: "City", value: (o) => o.shippingAddress?.city || "—" },
        { key: "total", label: "Total", value: (o) => Number(o.totalAmount) || 0, render: (o) => money(o.totalAmount) },
        { key: "status", label: "Status", value: (o) => o.orderStatus, render: (o) => <StatusBadge value={o.orderStatus} colors={orderColors} /> },
      ]} />
    </Panel>
  </ModuleBoundary>;
}

export function OrderTimeline({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders", "deliveries"]);
  const [picked, setPicked] = useState(null);
  const order = data.orders.find((item) => item._id === picked) || data.orders[0];
  const delivery = order && data.deliveries.find((d) => orderIdOf(d) === String(order._id));
  const events = !order ? [] : [
    { at: order.createdAt, title: "Order placed", detail: `${customerName(order)} · ${money(order.totalAmount)} · ${order.paymentMethod}`, color: "blue" },
    ...(isPaid(order.paymentStatus) ? [{ at: order.updatedAt, title: "Payment received", detail: `${order.paymentMethod} payment is ${order.paymentStatus}`, color: "teal" }] : []),
    ...(delivery?.statusHistory || []).map((entry) => ({ at: entry.updatedAt || entry.at, title: titleCase(entry.status), detail: entry.note || (delivery.assignedTo?.fullName ? `Rider: ${delivery.assignedTo.fullName}` : ""), color: entry.status === "failed" ? "red" : "violet" })),
    ...(order.deliveredAt ? [{ at: order.deliveredAt, title: "Delivered", detail: "Order completed", color: "teal" }] : []),
    ...(order.cancelledAt ? [{ at: order.cancelledAt, title: "Cancelled", detail: "Order was cancelled", color: "red" }] : []),
  ].sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Order Management" title="Order Timeline" subtitle="Follow one order from placement to delivery." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    {!data.orders.length ? <Empty title="No orders yet" detail="Timelines appear after your first order." /> : <>
      <Select label="Order" searchable data={data.orders.map((o) => ({ value: o._id, label: `${o.orderNumber} · ${customerName(o)} · ${titleCase(o.orderStatus)}` }))} value={order?._id || null} onChange={setPicked} w={{ base: "100%", sm: 460 }} mb="md" allowDeselect={false} />
      <Panel title={order.orderNumber} subtitle={`Placed ${dateTimeText(order.createdAt)}`} right={<StatusBadge value={order.orderStatus} colors={orderColors} />}>
        <Timeline active={events.length} bulletSize={22} lineWidth={2}>
          {events.map((event, index) => <Timeline.Item key={`${event.title}-${index}`} color={event.color} title={event.title}><Text size="xs" c="dimmed">{event.detail}</Text><Text size="xs" c="dimmed" mt={2}>{dateTimeText(event.at)}</Text></Timeline.Item>)}
        </Timeline>
        {!delivery && <Text size="xs" c="dimmed" mt="sm">No delivery has been created for this order yet.</Text>}
      </Panel>
    </>}
  </ModuleBoundary>;
}

export function OrderAnalytics({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  const orders = data.orders; const live = orders.filter((o) => o.orderStatus !== "cancelled");
  const revenue = live.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const count = (status) => orders.filter((o) => o.orderStatus === status).length;
  const byStatus = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((status) => ({ _id: status, status, count: count(status) }));
  const days = Array.from({ length: 14 }, (_, index) => { const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - (13 - index)); return { day, label: day.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), count: 0 }; });
  for (const order of orders) { const time = Date.parse(order.createdAt); const slot = days.find(({ day }) => time >= day.getTime() && time < day.getTime() + 86400000); if (slot) slot.count += 1; }
  const peak = Math.max(1, ...days.map((d) => d.count));
  const methods = ["COD", "ONLINE"].map((method) => ({ _id: method, method, count: orders.filter((o) => o.paymentMethod === method).length }));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Analytics & Reports" title="Order Analytics" subtitle="How orders are flowing through your store." />
    <PartialNote shown={orders.length} total={data.ordersTotal} noun="orders" />
    <StatGrid stats={[{ label: "Orders", value: orders.length, tone: "blue", icon: ShoppingBag }, { label: "Revenue", value: money(revenue), note: "Excludes cancelled", tone: "sage", icon: CircleDollarSign }, { label: "Delivered", value: `${orders.length ? Math.round((count("delivered") / orders.length) * 100) : 0}%`, note: `${count("delivered")} orders`, tone: "peach", icon: CheckCircle2 }, { label: "Cancelled", value: `${orders.length ? Math.round((count("cancelled") / orders.length) * 100) : 0}%`, note: `${count("cancelled")} orders`, tone: "rose", icon: XCircle }]} />
    <Panel title="Orders per day" subtitle="Last 14 days">
      <Group gap={6} align="flex-end" wrap="nowrap" h={130} role="img" aria-label="Orders per day, last 14 days">
        {days.map((d) => <Stack key={d.label} gap={4} align="center" style={{ flex: 1, minWidth: 0 }}><Text size="10px" c="dimmed">{d.count || ""}</Text><div style={{ width: "100%", maxWidth: 28, height: Math.max(3, (d.count / peak) * 90), borderRadius: 6, background: d.count ? "#0ea5e9" : "#d9dcec" }} /><Text size="9px" c="dimmed" ta="center">{d.label}</Text></Stack>)}
      </Group>
    </Panel>
    <Group align="flex-start" grow wrap="wrap">
      <Panel title="By status"><Stack gap="xs">{byStatus.map((row) => <div key={row.status}><Group justify="space-between"><Text size="sm">{titleCase(row.status)}</Text><Text size="sm" fw={600}>{row.count}</Text></Group><Progress value={orders.length ? (row.count / orders.length) * 100 : 0} color={orderColors[row.status]} size="sm" /></div>)}</Stack></Panel>
      <Panel title="By payment method"><Stack gap="xs">{methods.map((row) => <div key={row.method}><Group justify="space-between"><Text size="sm">{row.method === "COD" ? "Cash on delivery" : "Online"}</Text><Text size="sm" fw={600}>{row.count}</Text></Group><Progress value={orders.length ? (row.count / orders.length) * 100 : 0} size="sm" /></div>)}</Stack></Panel>
    </Group>
  </ModuleBoundary>;
}

const invoiceHtml = (order, storeName) => {
  const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const address = order.shippingAddress || {};
  const rows = (order.items || []).map((item) => `<tr><td>${esc(item.productName)}${item.color || item.size ? `<br><small>${esc([item.color, item.size].filter(Boolean).join(" / "))}</small>` : ""}</td><td class="r">${esc(item.quantity)}</td><td class="r">${esc(money(item.price))}</td><td class="r">${esc(money(item.subtotal))}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(order.orderNumber)}</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#0c2a3f;margin:40px}h1{margin:0 0 4px;font-size:24px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:9px 6px;border-bottom:1px solid #e3e3ea;text-align:left}th{font-size:12px;color:#666}.r{text-align:right}.tot td{border:0;padding:4px 6px}.big td{font-weight:700;font-size:16px}small{color:#777}.meta{display:flex;justify-content:space-between;gap:30px;margin-top:20px}</style></head><body>
  <h1>${esc(storeName)}</h1><div>Invoice ${esc(order.orderNumber)} · ${esc(dateText(order.createdAt))}</div>
  <div class="meta"><div><strong>Bill to</strong><br>${esc(address.fullName || customerName(order))}<br>${esc(address.addressLine)}<br>${esc([address.city, address.state, address.pincode].filter(Boolean).join(", "))}<br>${esc(address.phone)}</div><div><strong>Payment</strong><br>${esc(order.paymentMethod)} · ${esc(order.paymentStatus)}<br>Status: ${esc(order.orderStatus)}</div></div>
  <table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="tot"><tr><td class="r">Subtotal</td><td class="r" style="width:120px">${esc(money(order.subtotal))}</td></tr><tr><td class="r">Shipping</td><td class="r">${esc(money(order.shippingFee))}</td></tr>${Number(order.discount) ? `<tr><td class="r">Discount</td><td class="r">−${esc(money(order.discount))}</td></tr>` : ""}<tr class="big"><td class="r">Total</td><td class="r">${esc(money(order.totalAmount))}</td></tr></table></body></html>`;
};
const printInvoice = (order, storeName) => {
  const frame = Object.assign(document.createElement("iframe"), { title: "Invoice" });
  Object.assign(frame.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
  document.body.append(frame);
  frame.contentDocument.open(); frame.contentDocument.write(invoiceHtml(order, storeName)); frame.contentDocument.close();
  frame.onload = () => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 1500); };
  setTimeout(() => frame.onload?.(), 250);
};

export function Invoices({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  const [open, setOpen] = useState(null);
  const orders = data.orders.filter((o) => o.orderStatus !== "cancelled");
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Payment & Finance" title="Invoices" subtitle="Print or save a PDF invoice for any order." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <DataTable exportName="invoices" searchPlaceholder="Search orders or customers" rows={orders} columns={[
      { key: "order", label: "Invoice", value: (o) => o.orderNumber, sortable: true, render: (o) => <Text size="sm" fw={600}>{o.orderNumber}</Text> },
      { key: "date", label: "Date", value: (o) => o.createdAt, sortable: true, render: (o) => dateText(o.createdAt) },
      { key: "customer", label: "Customer", value: customerName },
      { key: "total", label: "Amount", value: (o) => Number(o.totalAmount) || 0, sortable: true, render: (o) => money(o.totalAmount) },
      { key: "payment", label: "Payment", value: (o) => o.paymentStatus, render: (o) => <StatusBadge value={o.paymentStatus} colors={paymentColors} /> },
      { key: "view", label: "", value: () => "", render: (o) => <Button size="xs" variant="light" leftSection={<FileText size={14} />} onClick={() => setOpen(o)}>View</Button> },
    ]} />
    <Modal opened={Boolean(open)} onClose={() => setOpen(null)} title={`Invoice ${open?.orderNumber || ""}`} size="lg" centered radius="lg">
      {open && <Stack gap="md">
        <Group justify="space-between"><div><Text fw={700}>{workspace.name}</Text><Text size="xs" c="dimmed">{dateText(open.createdAt)} · {open.paymentMethod} · <Badge size="xs" variant="light" color={paymentColors[open.paymentStatus] || "gray"}>{open.paymentStatus}</Badge></Text></div><Button leftSection={<Printer size={15} />} onClick={() => printInvoice(open, workspace.name)}>Print / Save PDF</Button></Group>
        <Text size="sm">Bill to: <b>{open.shippingAddress?.fullName || customerName(open)}</b>, {open.shippingAddress?.addressLine}, {open.shippingAddress?.city}, {open.shippingAddress?.state} {open.shippingAddress?.pincode}</Text>
        <Table.ScrollContainer minWidth={420}><Table><Table.Thead><Table.Tr><Table.Th>Item</Table.Th><Table.Th ta="right">Qty</Table.Th><Table.Th ta="right">Price</Table.Th><Table.Th ta="right">Amount</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{(open.items || []).map((item, index) => <Table.Tr key={index}><Table.Td>{item.productName}<Text size="xs" c="dimmed">{[item.color, item.size].filter(Boolean).join(" / ")}</Text></Table.Td><Table.Td ta="right">{item.quantity}</Table.Td><Table.Td ta="right">{money(item.price)}</Table.Td><Table.Td ta="right">{money(item.subtotal)}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>
        <Stack gap={2} align="flex-end"><Text size="sm">Subtotal {money(open.subtotal)}</Text><Text size="sm">Shipping {money(open.shippingFee)}</Text>{Number(open.discount) > 0 && <Text size="sm">Discount −{money(open.discount)}</Text>}<Text fw={700}>Total {money(open.totalAmount)}</Text></Stack>
      </Stack>}
    </Modal>
  </ModuleBoundary>;
}
