import { createElement, useMemo, useState } from "react";
import { Pagination, Switch } from "@mantine/core";
import { CheckCircle2, CircleDollarSign, Clock3, Download, Eye, Receipt, Search } from "lucide-react";
import { formatPrice } from "../../components/product/productOptions";
import { downloadCsv } from "./modules/helpers";
import productsViewStyles from "./productsViewStyles";

const TABS = [["", "All Orders"], ["pending", "Pending"], ["confirmed", "Confirmed"], ["processing", "Processing"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
const TITLES = { "": "All Orders", pending: "Pending Orders", confirmed: "Confirmed Orders", processing: "Processing Orders", shipped: "Shipped Orders", delivered: "Delivered Orders", cancelled: "Cancelled Orders" };
const OPEN_STATUSES = ["pending", "confirmed", "processing"];
const compact = (n) => Number(n || 0).toLocaleString("en-IN");
const dateText = (date) => (date ? new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const customerName = (order) => order.user?.fullName || order.shippingAddress?.fullName || "Customer";
const paymentState = (status) => (["paid", "success"].includes(status) ? "in" : ["failed", "refunded", "cancelled"].includes(status) ? "out" : "low");

// Same look as the Products page (shares its pv-* styles). Status editing, rider assignment and the details popup
// are passed in from AdminSection so their behaviour is unchanged.
export default function OrdersView({ orders, status, onStatusFilter, search, onSearch, totalOrders, page, totalPages, onPage, renderStatus, renderRider, onView }) {
  const [showStats, setShowStats] = useState(true);

  const stats = useMemo(() => {
    const live = orders.filter((order) => order.orderStatus !== "cancelled");
    return {
      revenue: live.reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0),
      open: orders.filter((order) => OPEN_STATUSES.includes(order.orderStatus)).length,
      delivered: orders.filter((order) => order.orderStatus === "delivered").length,
    };
  }, [orders]);

  const cards = [
    { label: "Total Orders", value: compact(totalOrders ?? orders.length), icon: Receipt, tone: "t1", note: status ? TITLES[status] : "All statuses" },
    { label: "Order Revenue", value: formatPrice(stats.revenue), icon: CircleDollarSign, tone: "t2", note: "Orders on this page" },
    { label: "Awaiting Fulfilment", value: compact(stats.open), icon: Clock3, tone: "t3", note: "Pending to processing" },
    { label: "Delivered", value: compact(stats.delivered), icon: CheckCircle2, tone: "t4", note: "Orders on this page" },
  ];

  const exportCsv = () => downloadCsv("orders", [
    { label: "Order", value: (o) => o.orderNumber }, { label: "Customer", value: customerName }, { label: "Email", value: (o) => o.user?.email || "" },
    { label: "Phone", value: (o) => o.shippingAddress?.phone || "" }, { label: "Placed", value: (o) => dateText(o.createdAt) }, { label: "Total", value: (o) => o.totalAmount },
    { label: "Payment", value: (o) => o.paymentStatus }, { label: "Status", value: (o) => o.orderStatus },
  ], orders);

  return <div className="pv">
    <style>{productsViewStyles}</style>
    <div className="pv-head">
      <div><h1 className="pv-title">{TITLES[status] || "Orders"}</h1><p className="pv-sub">Review customer orders, update their status and assign riders.</p></div>
      <div className="pv-actions"><button type="button" className="pv-btn" onClick={exportCsv} disabled={!orders.length}><Download size={16} />Export</button></div>
    </div>

    {showStats && <div className="pv-stats">{cards.map(({ label, value, icon, tone, note }) => <div key={label} className="pv-stat">
      <span className={`pv-stat-icon ${tone}`}>{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>
      <div><div className="pv-stat-label">{label}</div><div className="pv-stat-value">{value}</div><span className="pv-stat-note">{note}</span></div>
    </div>)}</div>}

    <div className="pv-toolbar">
      <div className="pv-tabs">{TABS.map(([key, label]) => <button key={key || "all"} type="button" className={`pv-tab${status === key ? " active" : ""}`} onClick={() => onStatusFilter(key)}>{label}{status === key && totalOrders != null ? ` (${compact(totalOrders)})` : ""}</button>)}</div>
      <div className="pv-tools">
        <label className="pv-search"><Search size={15} /><input placeholder="Search orders or customers" value={search} onChange={(event) => onSearch(event.currentTarget.value)} aria-label="Search orders or customers" /></label>
        <span className="pv-switch">Show Statistics<Switch checked={showStats} onChange={(event) => setShowStats(event.currentTarget.checked)} aria-label="Show statistics" /></span>
      </div>
    </div>

    <div className="pv-card">
      {!orders.length ? <div className="pv-empty">{search || status ? "No orders match these filters." : "No orders yet. Orders placed for this store will appear here."}</div>
        : <div style={{ overflowX: "auto" }}><table className="pv-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Total</th><th>Payment</th><th>Status</th><th>Assign rider</th><th style={{ width: 90 }}>Details</th></tr></thead>
          <tbody>{orders.map((order) => <tr key={order._id} className={order.orderStatus === "cancelled" ? "is-out" : ""}>
            <td style={{ fontWeight: 650 }}>{order.orderNumber}</td>
            <td><div className="pv-product-name">{customerName(order)}</div><div className="pv-product-cat">{order.user?.email || order.shippingAddress?.phone || "—"}</div></td>
            <td>{dateText(order.createdAt)}</td>
            <td style={{ fontWeight: 600 }}>{formatPrice(order.totalAmount)}</td>
            <td><span className={`pv-badge ${paymentState(order.paymentStatus)}`}>{String(order.paymentStatus || "pending")}</span></td>
            <td>{renderStatus(order)}</td>
            <td>{renderRider(order)}</td>
            <td><button type="button" className="pv-btn" style={{ height: 32, padding: "0 10px", fontSize: 12 }} onClick={() => onView(order)}><Eye size={14} />View</button></td>
          </tr>)}</tbody></table></div>}
      <div className="pv-foot">
        <span>Showing {orders.length} of {compact(totalOrders ?? orders.length)} orders{totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}</span>
        {totalPages > 1 && <Pagination value={page} onChange={onPage} total={totalPages} size="sm" />}
      </div>
    </div>
  </div>;
}
