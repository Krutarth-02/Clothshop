import { formatPrice } from "../../../components/product/productOptions";
import { useGetWorkspaceProductsQuery } from "../../../redux/auth/productApi";
import { useGetWorkspaceOrdersQuery, useGetWorkspacePaymentsQuery, useGetWorkspaceReviewsQuery } from "../../../redux/auth/adminApi";
import { useGetAdminDeliveriesQuery, useGetDeliveryBoysQuery } from "../../../features/adminDelivery/adminDeliveryApi";

export const money = (value) => formatPrice(Number(value) || 0);
export const dateText = (value) => { const time = Date.parse(value); return Number.isFinite(time) ? new Date(time).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"; };
export const dateTimeText = (value) => { const time = Date.parse(value); return Number.isFinite(time) ? new Date(time).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; };
export const titleCase = (value) => String(value || "").replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase());
export const customerName = (order) => order.user?.fullName || order.shippingAddress?.fullName || "Customer";
export const customerKey = (order) => String(order.user?._id || order.user?.email || order.shippingAddress?.phone || order._id);
export const productStock = (product) => Number(product.stock) || 0;
export const isPaid = (status) => ["paid", "success"].includes(status);

export const orderColors = { pending: "yellow", confirmed: "blue", processing: "indigo", shipped: "violet", delivered: "teal", cancelled: "red" };
export const deliveryColors = { pending: "yellow", searching: "yellow", assigned: "blue", accepted: "blue", pickup_started: "indigo", picked_up: "indigo", in_transit: "violet", out_for_delivery: "violet", delivered: "teal", failed: "red", cancelled: "red" };
export const paymentColors = { paid: "teal", success: "teal", pending: "yellow", failed: "red", refunded: "orange" };

const csvCell = (value) => { const text = String(value ?? ""); return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; };
// Columns are { key, label, value(row), render?(row), sortable? }. value() is the plain value used for search, sort and CSV.
export const downloadCsv = (filename, columns, rows) => {
  const lines = [columns.map((column) => csvCell(column.label)).join(","), ...rows.map((row) => columns.map((column) => csvCell(column.value(row))).join(","))];
  const url = URL.createObjectURL(new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `${filename}-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Groups orders into customers (the backend has no customer list endpoint, so this is derived from orders).
export const deriveCustomers = (orders) => {
  const map = new Map();
  for (const order of orders) {
    const key = customerKey(order);
    const entry = map.get(key) || { key, name: customerName(order), email: order.user?.email || "", phone: order.shippingAddress?.phone || "", orders: [], spent: 0, latest: order.createdAt, addresses: new Map() };
    entry.orders.push(order);
    if (order.orderStatus !== "cancelled") entry.spent += Number(order.totalAmount) || 0;
    if (Date.parse(order.createdAt) > Date.parse(entry.latest)) entry.latest = order.createdAt;
    const address = order.shippingAddress;
    if (address) entry.addresses.set([address.addressLine, address.city, address.state, address.pincode].join("|"), address);
    map.set(key, entry);
  }
  return [...map.values()].map((entry) => ({ ...entry, addresses: [...entry.addresses.values()], count: entry.orders.length }));
};

// Loads only what a module asks for. Orders/deliveries arrive as the latest 100, products as the first 50, so
// pages show a "latest N" note when the store is bigger than that.
export function useWorkspaceData(workspace, needs) {
  const id = workspace?._id;
  const want = (key) => Boolean(id && needs.includes(key));
  const products = useGetWorkspaceProductsQuery({ workspaceId: id, page: 1, limit: 50 }, { skip: !want("products") });
  const orders = useGetWorkspaceOrdersQuery({ workspaceId: id, page: 1, limit: 100 }, { skip: !want("orders") });
  const payments = useGetWorkspacePaymentsQuery(id, { skip: !want("payments") });
  const reviews = useGetWorkspaceReviewsQuery(id, { skip: !want("reviews") });
  const deliveries = useGetAdminDeliveriesQuery({ workspaceId: id, limit: 100 }, { skip: !want("deliveries") });
  const riders = useGetDeliveryBoysQuery({ workspaceId: id, limit: 100 }, { skip: !want("riders") });
  const queries = { products, orders, payments, reviews, deliveries, riders };
  const used = needs.map((key) => queries[key]);
  return {
    products: products.currentData?.products || [],
    productsTotal: products.currentData?.totalProducts,
    orders: orders.currentData?.data || [],
    ordersTotal: orders.currentData?.pagination?.total,
    payments: payments.currentData?.data || [],
    reviews: reviews.currentData?.data || [],
    deliveries: deliveries.currentData?.data || [],
    riders: riders.currentData?.data || [],
    loading: used.some((query) => query.isLoading),
    error: used.some((query) => query.isError),
    refetch: () => used.forEach((query) => query.refetch?.()),
  };
}
