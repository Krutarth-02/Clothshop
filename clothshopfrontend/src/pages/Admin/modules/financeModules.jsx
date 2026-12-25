import { Badge, Text } from "@mantine/core";
import { Banknote, CircleDollarSign, Clock, RotateCcw, Wallet } from "lucide-react";
import { customerName, dateText, isPaid, money, orderColors, paymentColors, titleCase, useWorkspaceData } from "./helpers";
import { DataTable, ModuleBoundary, ModuleHeader, Panel, PartialNote, StatGrid, StatusBadge } from "./ui";

const sum = (list, pick) => list.reduce((total, item) => total + (Number(pick(item)) || 0), 0);

export function PaymentMethods({ workspace }) {
  const data = useWorkspaceData(workspace, ["payments"]);
  const methods = [...new Set(data.payments.map((p) => p.paymentMethod))].map((method) => {
    const mine = data.payments.filter((p) => p.paymentMethod === method);
    return { _id: method, method, count: mine.length, collected: sum(mine.filter((p) => isPaid(p.paymentStatus)), (p) => p.amount), pending: sum(mine.filter((p) => p.paymentStatus === "pending"), (p) => p.amount), failed: mine.filter((p) => p.paymentStatus === "failed").length };
  });
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Payment & Finance" title="Payment Methods" subtitle="How customers pay, and how much each method brings in." />
    <StatGrid stats={[{ label: "Methods in use", value: methods.length, tone: "blue", icon: Wallet }, { label: "Collected", value: money(sum(data.payments.filter((p) => isPaid(p.paymentStatus)), (p) => p.amount)), tone: "sage", icon: CircleDollarSign }, { label: "Pending", value: money(sum(data.payments.filter((p) => p.paymentStatus === "pending"), (p) => p.amount)), tone: "peach", icon: Clock }]} />
    <DataTable exportName="payment-methods" searchPlaceholder="Search methods" rows={methods} minWidth={560} columns={[{ key: "method", label: "Method", value: (r) => (r.method === "COD" ? "Cash on delivery" : titleCase(String(r.method).toLowerCase())), sortable: true }, { key: "count", label: "Payments", value: (r) => r.count, sortable: true }, { key: "collected", label: "Collected", value: (r) => r.collected, sortable: true, render: (r) => money(r.collected) }, { key: "pending", label: "Pending", value: (r) => r.pending, sortable: true, render: (r) => money(r.pending) }, { key: "failed", label: "Failed", value: (r) => r.failed, sortable: true }]} />
  </ModuleBoundary>;
}

export function CodManagement({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  const cod = data.orders.filter((o) => o.paymentMethod === "COD" && o.orderStatus !== "cancelled");
  const collected = cod.filter((o) => isPaid(o.paymentStatus)); const outstanding = cod.filter((o) => !isPaid(o.paymentStatus));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Payment & Finance" title="COD Management" subtitle="Cash-on-delivery orders and the cash still to be collected." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <StatGrid stats={[{ label: "COD orders", value: cod.length, tone: "blue", icon: Banknote }, { label: "Cash collected", value: money(sum(collected, (o) => o.totalAmount)), note: `${collected.length} orders`, tone: "sage", icon: CircleDollarSign }, { label: "Still to collect", value: money(sum(outstanding, (o) => o.totalAmount)), note: `${outstanding.length} orders`, tone: "peach", icon: Clock }]} />
    <DataTable exportName="cod-orders" searchPlaceholder="Search COD orders" rows={cod} columns={[
      { key: "order", label: "Order", value: (o) => o.orderNumber, render: (o) => <Text size="sm" fw={600}>{o.orderNumber}</Text> },
      { key: "customer", label: "Customer", value: customerName },
      { key: "date", label: "Placed", value: (o) => o.createdAt, sortable: true, render: (o) => dateText(o.createdAt) },
      { key: "amount", label: "Amount", value: (o) => Number(o.totalAmount) || 0, sortable: true, render: (o) => money(o.totalAmount) },
      { key: "cash", label: "Cash", value: (o) => o.paymentStatus, render: (o) => <StatusBadge value={isPaid(o.paymentStatus) ? "paid" : o.paymentStatus} colors={paymentColors} /> },
      { key: "status", label: "Order", value: (o) => o.orderStatus, render: (o) => <StatusBadge value={o.orderStatus} colors={orderColors} /> },
    ]} />
  </ModuleBoundary>;
}

export function RefundManagement({ workspace }) {
  const data = useWorkspaceData(workspace, ["payments"]);
  const refunds = data.payments.filter((p) => p.paymentStatus === "refunded" || Number(p.refundedAmount) > 0);
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Payment & Finance" title="Refund Management" subtitle="Payments that have been refunded to customers." />
    <StatGrid stats={[{ label: "Refunds", value: refunds.length, tone: "rose", icon: RotateCcw }, { label: "Amount refunded", value: money(sum(refunds, (p) => p.refundedAmount || p.amount)), tone: "peach", icon: CircleDollarSign }]} />
    <DataTable exportName="refunds" searchPlaceholder="Search refunds" rows={refunds} columns={[
      { key: "order", label: "Order", value: (p) => p.order?.orderNumber || "—", render: (p) => <Text size="sm" fw={600}>{p.order?.orderNumber || "—"}</Text> },
      { key: "customer", label: "Customer", value: (p) => p.user?.fullName || "Customer" },
      { key: "method", label: "Method", value: (p) => p.paymentMethod },
      { key: "refunded", label: "Refunded", value: (p) => Number(p.refundedAmount || p.amount) || 0, sortable: true, render: (p) => money(p.refundedAmount || p.amount) },
      { key: "date", label: "Refunded on", value: (p) => p.refundedAt || p.updatedAt, sortable: true, render: (p) => dateText(p.refundedAt || p.updatedAt) },
      { key: "ref", label: "Reference", value: (p) => p.refundId || "—" },
    ]} />
  </ModuleBoundary>;
}

export function FinancialReports({ workspace }) {
  const data = useWorkspaceData(workspace, ["payments", "orders"]);
  const months = Array.from({ length: 6 }, (_, index) => { const day = new Date(); day.setDate(1); day.setHours(0, 0, 0, 0); day.setMonth(day.getMonth() - (5 - index)); return { _id: day.toISOString(), day, label: day.toLocaleDateString("en-IN", { month: "short", year: "numeric" }), revenue: 0, refunds: 0, orders: 0 }; });
  const slot = (value) => { const time = Date.parse(value); return months.find(({ day }) => time >= day.getTime() && time < new Date(day.getFullYear(), day.getMonth() + 1, 1).getTime()); };
  for (const payment of data.payments) { const at = slot(payment.paidAt || payment.createdAt); if (!at) continue; if (isPaid(payment.paymentStatus)) at.revenue += Number(payment.amount) || 0; at.refunds += Number(payment.refundedAmount) || 0; }
  for (const order of data.orders) { const at = slot(order.createdAt); if (at) at.orders += 1; }
  const rows = months.map((m) => ({ ...m, net: m.revenue - m.refunds }));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Payment & Finance" title="Financial Reports" subtitle="Revenue, refunds and net income for the last six months." />
    <StatGrid stats={[{ label: "Revenue (6 mo)", value: money(sum(rows, (r) => r.revenue)), tone: "sage", icon: CircleDollarSign }, { label: "Refunds", value: money(sum(rows, (r) => r.refunds)), tone: "rose", icon: RotateCcw }, { label: "Net income", value: money(sum(rows, (r) => r.net)), tone: "blue", icon: Wallet }]} />
    <Panel title="Month by month" subtitle="Revenue counts paid payments only."><DataTable exportName="financial-report" searchPlaceholder="Search months" rows={rows} minWidth={560} pageSize={12} columns={[{ key: "label", label: "Month", value: (r) => r.label }, { key: "orders", label: "Orders", value: (r) => r.orders }, { key: "revenue", label: "Revenue", value: (r) => r.revenue, render: (r) => money(r.revenue) }, { key: "refunds", label: "Refunds", value: (r) => r.refunds, render: (r) => money(r.refunds) }, { key: "net", label: "Net", value: (r) => r.net, render: (r) => <Badge variant="light" color={r.net >= 0 ? "teal" : "red"}>{money(r.net)}</Badge> }]} /></Panel>
  </ModuleBoundary>;
}
