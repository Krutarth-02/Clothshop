import { useMemo, useState } from "react";
import { createElement } from "react";
import { useFormik } from "formik";
import { ActionIcon, Badge, Button, Group, Modal, NumberInput, Pagination, Paper, Select, SimpleGrid, Stack, Switch, Table, TagsInput, Text, TextInput, Textarea, Title, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { ArrowUpRight, CircleDollarSign, Heart, Package, Pencil, Plus, Sparkles, Star, Tags, Trash2, Users, Warehouse } from "lucide-react";
import { useWriteProductDescriptionMutation } from "../../redux/auth/aiApi";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import ProductsView from "./ProductsView";
import { ColorPicker, SizePicker } from "./ProductVariantPickers";
import ProductImageDropzone from "./ProductImageDropzone";
import CategoriesView from "./CategoriesView";
import OrdersView from "./OrdersView";
import PageShell from "./PageShell";
import { formatPrice } from "../../components/product/productOptions";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";
import { useAssignDeliveryMutation, useGetAdminDeliveriesQuery, useGetDeliveryBoysQuery } from "../../features/adminDelivery/adminDeliveryApi";
import { useGetWorkspaceProductsQuery } from "../../redux/auth/productApi";
import { useCreateWorkspaceCategoryMutation, useDeleteWorkspaceCategoryMutation, useGetWorkspaceCategoriesQuery, useUpdateWorkspaceCategoryMutation } from "../../redux/auth/categoryApi";
import {
  useCreateWorkspaceProductMutation,
  useDeleteWorkspaceProductMutation,
  useGetPaymentStatsQuery,
  useGetWorkspaceOrdersQuery,
  useGetWorkspacePaymentsQuery,
  useGetWorkspaceReviewsQuery,
  useUpdateOrderStatusMutation,
  useUpdateWorkspaceProductMutation,
} from "../../redux/auth/adminApi";

const orderStatuses = ["confirmed", "processing", "shipped", "delivered", "cancelled"];
const productCategories = ["Men", "Women", "Boys", "Girls", "Baby", "Electronics"];
const emptyProducts = [];
const emptyRows = [];

const PREVIEW_CSS = ".pp-layout{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:24px;align-items:start}.pp-side{position:sticky;top:0}.pp-card{border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#fff;text-align:left}.pp-img{position:relative;aspect-ratio:4/5;background:#e6e3dc;display:flex;align-items:center;justify-content:center;color:#9ca3af;overflow:hidden}.pp-img img{width:100%;height:100%;object-fit:cover;transition:transform .4s ease}.pp-heart{position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;color:#111}.pp-tag{position:absolute;top:12px;left:12px;background:#fff;font-size:12px;padding:4px 10px}.pp-quick{position:absolute;bottom:12px;right:12px;background:#fff;color:#111;font-size:12px;padding:5px 10px;display:inline-flex;align-items:center;gap:4px}.pp-body{padding:11px;display:flex;flex-direction:column;gap:4px}@media (max-width:860px){.pp-layout{grid-template-columns:1fr}.pp-side{display:none}}";

// Live preview of the product card exactly as shoppers see it in the store (same layout as the storefront ProductCard),
// plus the extra details shown on the product page. Reads the form values as they are typed.
function ProductPreview({ values }) {
  const [broken, setBroken] = useState("");
  const [hovered, setHovered] = useState(false);
  const image = String(values.image || "").trim();
  const colors = [].concat(values.color || []);
  const sizes = [].concat(values.size || []);
  const stock = Number(values.stock) || 0;
  return <aside className="pp-side">
    <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={8} style={{ letterSpacing: ".08em" }}>Store preview</Text>
    <div className="pp-card" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="pp-img">
        {image && broken !== image ? <img src={image} alt="" onError={() => setBroken(image)} style={{ transform: hovered ? "scale(1.04)" : "scale(1)" }} /> : <Package size={40} strokeWidth={1.3} />}
        <span className="pp-heart"><Heart size={15} /></span>
        {stock <= 0 && <span className="pp-tag">Unavailable</span>}
        <span className="pp-quick">Quick look <ArrowUpRight size={12} /></span>
      </div>
      <div className="pp-body">
        <Text size="xs" c="dimmed" lineClamp={1}>{values.category || "The collection"}</Text>
        <Group justify="space-between" gap={12} align="flex-start" wrap="nowrap">
          <Text fw={500} size="sm" lineClamp={2} mih={40} style={{ flex: 1, minWidth: 0 }} c={values.name ? undefined : "dimmed"}>{values.name || "Product name"}</Text>
          <Text size="sm" style={{ flexShrink: 0, whiteSpace: "nowrap" }}>{formatPrice(Number(values.price) || 0)}</Text>
        </Group>
      </div>
    </div>
    <Text size="xs" fw={700} c="dimmed" tt="uppercase" mt="md" mb={6} style={{ letterSpacing: ".08em" }}>On the product page</Text>
    <Stack gap={6}>
      <Text size="sm" c="dimmed" lineClamp={4}>{values.description || "Your description will appear here."}</Text>
      {colors.length > 0 && <Group gap={4}>{colors.slice(0, 6).map((color) => <Badge key={color} variant="light" color="gray" size="sm">{color}</Badge>)}</Group>}
      {sizes.length > 0 && <Group gap={4}>{sizes.slice(0, 8).map((size) => <Badge key={size} variant="outline" color="dark" size="sm" radius="sm">{size}</Badge>)}</Group>}
      <Badge variant="light" color={stock > 0 ? "green" : "red"} size="sm" w="fit-content">{stock > 0 ? `${stock} in stock` : "Out of stock"}</Badge>
    </Stack>
  </aside>;
}

export default function AdminSection({ section, workspace }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [productPage, setProductPage] = useState(1);
  // The status filter lives in the URL so the sidebar links (?status=shipped …) and the dropdown stay in sync.
  const orderStatus = searchParams.get("status") || "";
  const setOrderStatus = (value) => setSearchParams((previous) => { const next = new URLSearchParams(previous); if (value) next.set("status", value); else next.delete("status"); return next; }, { replace: true });
  const [orderPageState, setOrderPageState] = useState({ page: 1, status: "" });
  const orderPage = orderPageState.status === orderStatus ? orderPageState.page : 1;
  const setOrderPage = (page) => setOrderPageState({ page, status: orderStatus });
  const [orderSearch, setOrderSearch] = useState(() => searchParams.get("search") || "");
  const urlSearch = searchParams.get("search") || "";
  // Keep the filter in step when a link (e.g. an AI assistant card) changes ?search= on this page.
  const [syncedUrlSearch, setSyncedUrlSearch] = useState(urlSearch);
  if (urlSearch !== syncedUrlSearch) {
    setSyncedUrlSearch(urlSearch);
    if (urlSearch) { setSearch(urlSearch); setProductPage(1); }
  }
  const [selectedOrder, setSelectedOrder] = useState(null);
  const productsQuery = useGetWorkspaceProductsQuery({ workspaceId: workspace?._id, page: productPage, limit: 50, search }, { skip: !workspace?._id || !["products", "inventory", "categories"].includes(section) });
  const categoryQuery = useGetWorkspaceCategoriesQuery(workspace?._id, { skip: !workspace?._id || !["products", "categories"].includes(section) });
  const ordersQuery = useGetWorkspaceOrdersQuery({ workspaceId: workspace?._id, page: orderPage, limit: section === "orders" && orderSearch ? 100 : 20, ...(section === "orders" && orderStatus ? { status: orderStatus } : {}) }, { skip: !workspace?._id || !["orders", "customers"].includes(section) });
  const reviewsQuery = useGetWorkspaceReviewsQuery(workspace?._id, { skip: !workspace?._id || section !== "reviews" });
  const paymentsQuery = useGetWorkspacePaymentsQuery(workspace?._id, { skip: !workspace?._id || section !== "payments" });
  const statsQuery = useGetPaymentStatsQuery(undefined, { skip: section !== "payments" });
  const deliveriesQuery = useGetAdminDeliveriesQuery({ workspaceId: workspace?._id, limit: 100 }, { skip: !workspace?._id || section !== "orders" });
  const ridersQuery = useGetDeliveryBoysQuery({ workspaceId: workspace?._id, status: "active", limit: 100 }, { skip: !workspace?._id || section !== "orders" });
  const [assignDelivery, assignState] = useAssignDeliveryMutation();
  const [createProduct, createState] = useCreateWorkspaceProductMutation();
  const [writeDescription, writeState] = useWriteProductDescriptionMutation();
  const writeWithAi = () => {
    const { name, category, color, size, description } = formik.values;
    if (String(name).trim().length < 2) { toast.error("Enter the product name first so the AI knows what to write about."); return; }
    writeDescription({ workspaceId: workspace._id, name, category, color: [].concat(color || []).join(", "), sizes: [].concat(size || []).join(", "), description })
      .unwrap()
      .then((result) => { formik.setFieldValue("description", result.data.description); toast.success("Description written. You can edit it before saving."); })
      .catch((error) => toast.error(error?.data?.message || "The AI could not write a description."));
  };
  const [updateProduct, updateState] = useUpdateWorkspaceProductMutation();
  const [deleteProduct] = useDeleteWorkspaceProductMutation();
  const [updateOrder, orderState] = useUpdateOrderStatusMutation();
  const [modalOpen, modal] = useDisclosure(false);
  const [editing, setEditing] = useState(null);
  // /admin/products?new=1 opens the add form (used by links such as the AI assistant).
  const wantsNew = section === "products" && searchParams.get("new") === "1";
  const clearNew = () => { if (searchParams.get("new")) setSearchParams((previous) => { const next = new URLSearchParams(previous); next.delete("new"); return next; }, { replace: true }); };

  const products = productsQuery.currentData?.products || emptyProducts;
  const categoryFilter = searchParams.get("category") || "";
  const visibleProducts = categoryFilter ? products.filter((product) => String(product.category || "").trim().toLowerCase() === categoryFilter.toLowerCase()) : products;
  const savedCategories = categoryQuery.currentData?.data || emptyRows;
  const categories = useMemo(() => {
    const savedByName = new Map(savedCategories.map((category) => [category.name.toLowerCase(), category]));
    const standard = productCategories.map((name) => {
      const stored = savedByName.get(name.toLowerCase());
      if (stored) return stored;
      const matching = products.filter((product) => String(product.category || "").trim().toLowerCase() === name.toLowerCase());
      return { name, slug: name.toLowerCase(), isActive: true, productCount: matching.length, stock: matching.reduce((total, product) => total + (Number(product.stock) || 0), 0), standard: true };
    });
    return [...standard, ...savedCategories.filter((category) => !productCategories.some((name) => name.toLowerCase() === category.name.toLowerCase()))];
  }, [products, savedCategories]);
  const orders = ordersQuery.currentData?.data || emptyRows;
  const visibleOrders = orders.filter((order) => `${order.orderNumber} ${order.user?.fullName || order.shippingAddress?.fullName || ""} ${order.user?.email || ""}`.toLowerCase().includes(orderSearch.trim().toLowerCase()));
  const reviews = reviewsQuery.currentData?.data || emptyRows;
  const payments = paymentsQuery.currentData?.data || emptyRows;
  const paymentStats = statsQuery.currentData?.data || emptyRows;
  const customers = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      const user = order.user || {};
      const key = user._id || user.email || order.shippingAddress?.phone || order._id;
      if (!map.has(key)) map.set(key, { ...user, name: user.fullName || order.shippingAddress?.fullName || "Customer", email: user.email || "—", phone: user.phone || order.shippingAddress?.phone || "—", orders: 0, spent: 0, latest: order.createdAt });
      const customer = map.get(key);
      customer.orders += 1;
      customer.spent += Number(order.totalAmount) || 0;
      if (new Date(order.createdAt) > new Date(customer.latest)) customer.latest = order.createdAt;
    });
    return [...map.values()].sort((a, b) => new Date(b.latest) - new Date(a.latest));
  }, [orders]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: editing?.name || "", description: editing?.description || "", price: editing?.price ?? "",
      stock: editing?.stock ?? "", category: editing?.category?._id || editing?.category || "", images: Array.isArray(editing?.images) && editing.images.length ? editing.images : editing?.image ? [editing.image] : [],
      color: Array.isArray(editing?.color) ? editing.color : [], size: Array.isArray(editing?.size) ? editing.size : [],
    },
    validate: (values) => {
      const errors = {};
      if (!values.name.trim()) errors.name = "Product name is required.";
      if (!values.description.trim()) errors.description = "Description is required.";
      if (!values.category.trim()) errors.category = "Category is required.";
      if (values.price === "" || !Number.isFinite(Number(values.price)) || Number(values.price) < 0) errors.price = "Enter a valid price.";
      if (values.stock === "" || !Number.isInteger(Number(values.stock)) || Number(values.stock) < 0) errors.stock = "Enter a whole number of units.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      const body = { name: values.name.trim(), description: values.description.trim(), price: Number(values.price), stock: Number(values.stock), category: values.category.trim(), images: values.images, image: values.images[0] || "", color: values.color, size: values.size };
      try {
        if (editing) await updateProduct({ workspaceId: workspace._id, productId: editing._id, ...body }).unwrap();
        else await createProduct({ workspaceId: workspace._id, ...body }).unwrap();
        toast.success(editing ? "Product updated." : "Product created.");
        modal.close(); clearNew();
        setEditing(null);
        actions.resetForm();
      } catch (error) { actions.setStatus(error?.data?.message || "Unable to save the product."); }
    },
  });
  const openCreate = () => { setEditing(null); formik.resetForm(); modal.open(); };
  const openEdit = (product) => { setEditing(product); modal.open(); };
  const removeProduct = async (product) => {
    if (!window.confirm(`Deactivate ${product.name}?`)) return;
    try { await deleteProduct({ workspaceId: workspace._id, productId: product._id }).unwrap(); toast.success("Product deactivated."); }
    catch (error) { toast.error(error?.data?.message || "Unable to deactivate the product."); }
  };
  const removeMany = async (list) => {
    if (!list.length || !window.confirm(`Deactivate ${list.length} product${list.length === 1 ? "" : "s"}?`)) return;
    const results = await Promise.allSettled(list.map((product) => deleteProduct({ workspaceId: workspace._id, productId: product._id }).unwrap()));
    const failed = results.filter((result) => result.status === "rejected").length;
    if (failed) toast.error(`${failed} could not be deactivated.`); else toast.success("Products deactivated.");
  };
  const changeOrder = async (order, status) => {
    if (!status || status === order.orderStatus) return;
    try { await updateOrder({ orderId: order._id, status }).unwrap(); toast.success("Order status updated."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update this order."); }
  };

  const deliveryByOrder = new Map((deliveriesQuery.currentData?.data || emptyRows).map((delivery) => [String(delivery.orderId?._id || delivery.orderId), delivery]));
  const titleMap = { products: "Products", categories: "Categories", inventory: "Inventory", orders: "Orders", customers: "Customers", reviews: "Reviews", payments: "Payments" };
  const captionMap = { products: "Add and manage the products in your workspace.", categories: "Browse the product categories used in your workspace.", inventory: "Monitor and update stock levels for your products.", orders: "Review customer orders and update fulfillment status.", customers: "Customer details are summarized from orders in this workspace.", reviews: "Read customer feedback for products in this workspace.", payments: "Payment activity and collection summary for your workspace." };
  if (!workspace) return <Paper withBorder p="xl"><Stack align="center"><Package size={28} /><Title order={3}>Create a workspace to continue</Title><Text c="dimmed">Admin tools are scoped to a workspace. Create one from the dashboard first.</Text></Stack></Paper>;

  const n = (value) => Number(value || 0).toLocaleString("en-IN");
  const shell = (() => {
    const subtitle = captionMap[section];
    if (section === "inventory") {
      const stock = (product) => Number(product.stock) || 0;
      return { title: "Inventory", subtitle, stats: [
        { label: "Total Products", value: n(productsQuery.currentData?.totalProducts ?? products.length), icon: Package, tone: "t1", note: "In your catalogue" },
        { label: "Units in Stock", value: n(products.reduce((sum, product) => sum + stock(product), 0)), icon: Warehouse, tone: "t2", note: "On this page" },
        { label: "Low Stock", value: n(products.filter((product) => stock(product) > 0 && stock(product) <= 10).length), icon: Tags, tone: "t4", note: "10 units or fewer" },
        { label: "Out of Stock", value: n(products.filter((product) => stock(product) <= 0).length), icon: Star, tone: "t3", note: "Needs restocking" },
      ], actions: <><label className="pv-search"><Package size={15} /><input placeholder="Search products" value={search} onChange={(event) => { setSearch(event.currentTarget.value); setProductPage(1); }} aria-label="Search products" /></label><button type="button" className="pv-btn primary" onClick={openCreate}><Plus size={16} />Add New Product</button></> };
    }
    if (section === "customers") {
      const spent = customers.reduce((sum, customer) => sum + customer.spent, 0);
      const orderCount = customers.reduce((sum, customer) => sum + customer.orders, 0);
      return { title: "Customers", subtitle, stats: [
        { label: "Customers", value: n(customers.length), icon: Users, tone: "t1", note: "From recent orders" },
        { label: "Orders", value: n(orderCount), icon: Package, tone: "t2", note: "Placed by these customers" },
        { label: "Order Value", value: formatPrice(spent), icon: CircleDollarSign, tone: "t3", note: "Total across orders" },
        { label: "Avg. per Customer", value: formatPrice(customers.length ? spent / customers.length : 0), icon: Star, tone: "t4", note: "Order value" },
      ] };
    }
    if (section === "reviews") {
      const visible = reviews.filter((review) => review.isApproved).length;
      const rated = reviews.filter((review) => Number(review.rating));
      return { title: "Reviews", subtitle, stats: [
        { label: "Total Reviews", value: n(reviews.length), icon: Star, tone: "t1", note: "From customers" },
        { label: "Average Rating", value: rated.length ? (rated.reduce((sum, review) => sum + Number(review.rating), 0) / rated.length).toFixed(1) : "—", icon: Star, tone: "t4", note: "Out of 5" },
        { label: "Visible", value: n(visible), icon: Package, tone: "t2", note: "Shown in your store" },
        { label: "Pending", value: n(reviews.length - visible), icon: Tags, tone: "t3", note: "Awaiting approval" },
      ] };
    }
    if (section === "payments") {
      const volume = paymentStats.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const transactions = paymentStats.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
      return { title: "Payments", subtitle, stats: [
        { label: "Payment Volume", value: statsQuery.isLoading ? "—" : formatPrice(volume), icon: CircleDollarSign, tone: "t1", note: "All payments" },
        { label: "Transactions", value: statsQuery.isLoading ? "—" : n(transactions), icon: Package, tone: "t2", note: "Total count" },
        { label: "Payment Statuses", value: statsQuery.isLoading ? "—" : n(paymentStats.length), icon: Tags, tone: "t3", note: "Distinct states" },
        { label: "Records Shown", value: n(payments.length), icon: Star, tone: "t4", note: "Latest payments" },
      ] };
    }
    return null;
  })();
  const sectionQuery = { products: productsQuery, categories: categoryQuery, inventory: productsQuery, orders: ordersQuery, customers: ordersQuery, reviews: reviewsQuery, payments: paymentsQuery }[section];
  return <Stack gap="lg">
    {!["products", "categories", "orders", "inventory", "customers", "reviews", "payments"].includes(section) && <Group justify="space-between" align="flex-end" wrap="wrap"><div><Text className="admin-eyebrow">{workspace.name} · WORKSPACE</Text><Title order={1} className="admin-heading">{titleMap[section] || "Dashboard"}</Title><Text size="sm" c="dimmed">{captionMap[section]}</Text></div>
          <Group>{section === "orders" && <><TextInput placeholder="Search orders or customers" value={orderSearch} onChange={(event) => setOrderSearch(event.currentTarget.value)} leftSection={<Package size={15} />} /><Select aria-label="Filter orders by status" placeholder="All statuses" clearable data={["pending", ...orderStatuses].map((status) => ({ value: status, label: status }))} value={orderStatus || null} onChange={(value) => { setOrderStatus(value || ""); setOrderPage(1); }} w={155} /></>}{(["products", "inventory"].includes(section)) && <><TextInput placeholder="Search products" value={search} onChange={(event) => { setSearch(event?.currentTarget?.value || ""); setProductPage(1); }} leftSection={<Package size={15} />} /><Button color="dark" leftSection={<Plus size={16} />} onClick={openCreate}>Add product</Button></>}</Group>
        </Group>}
    {sectionQuery?.isLoading ? <LoadingState label={`Loading ${titleMap[section].toLowerCase()}`} /> : sectionQuery?.isError ? <ErrorAlert title={`${titleMap[section]} could not load`} onRetry={sectionQuery.refetch} /> : <>
      {section === "products" && <ProductsView workspaceId={workspace._id} products={visibleProducts} totalProducts={productsQuery.currentData?.totalProducts} search={search} onSearch={(value) => { setSearch(value); setProductPage(1); }} page={productPage} totalPages={productsQuery.currentData?.totalPages || 1} onPage={setProductPage} categoryFilter={categoryFilter} onCategory={(name) => navigate(name ? `/admin/products?category=${encodeURIComponent(name)}` : "/admin/products")} categories={categories.map((category) => category.name)} onAdd={openCreate} onEdit={openEdit} onRemove={removeProduct} onRemoveMany={removeMany} />}
      {section === "categories" && <CategoriesPanel workspaceId={workspace._id} categories={categories} onSelect={(name) => navigate(`/admin/products?category=${encodeURIComponent(name)}`)} />}
      {section === "inventory" && <PageShell {...shell}><><InventoryTable products={products} onUpdate={(product, stock) => updateProduct({ workspaceId: workspace._id, productId: product._id, stock }).unwrap().then(() => toast.success("Stock updated.")).catch((error) => toast.error(error?.data?.message || "Unable to update stock."))} busy={updateState.isLoading} />{(productsQuery.currentData?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {productPage} of {productsQuery.currentData.totalPages} · {productsQuery.currentData.totalProducts} products</Text><Pagination value={productPage} onChange={setProductPage} total={productsQuery.currentData.totalPages} size="sm" /></Group>}</></PageShell>}
      {section === "orders" && <OrdersView orders={visibleOrders} status={orderStatus} onStatusFilter={(value) => { setOrderStatus(value); setOrderPage(1); }} search={orderSearch} onSearch={setOrderSearch}
        totalOrders={ordersQuery.currentData?.pagination?.total} page={orderPage} totalPages={ordersQuery.currentData?.pagination?.totalPages || 1} onPage={setOrderPage} onView={setSelectedOrder}
        renderStatus={(order) => <Select aria-label={`Status for ${order.orderNumber}`} data={order.orderStatus === "pending" ? [{ value: "pending", label: "pending", disabled: true }, ...orderStatuses] : orderStatuses} value={order.orderStatus} onChange={(value) => changeOrder(order, value)} disabled={orderState.isLoading || ["delivered", "cancelled"].includes(order.orderStatus)} w={140} size="xs" />}
        renderRider={(order) => <AssignRiderCell order={order} delivery={deliveryByOrder.get(String(order._id))} riders={ridersQuery.currentData?.data || emptyRows} loading={ridersQuery.isLoading} busy={assignState.isLoading} unavailable={ridersQuery.isError || deliveriesQuery.isError}
          onAssign={(delivery, deliveryBoyId) => assignDelivery({ workspaceId: workspace._id, deliveryId: delivery._id, deliveryBoyId }).unwrap().then(() => toast.success("Delivery assigned.")).catch((error) => toast.error(error?.data?.message || "Could not assign this delivery."))} />} />}
      {section === "customers" && <PageShell {...shell}><><CustomersTable customers={customers} />{(ordersQuery.currentData?.pagination?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {orderPage} of {ordersQuery.currentData.pagination.totalPages} · customers from orders</Text><Pagination value={orderPage} onChange={setOrderPage} total={ordersQuery.currentData.pagination.totalPages} size="sm" /></Group>}</></PageShell>}
      {section === "reviews" && <PageShell {...shell}><ReviewsTable reviews={reviews} /></PageShell>}
      {section === "payments" && <PageShell {...shell}><PaymentsPanel payments={payments} /></PageShell>}
    </>}
    <Modal opened={modalOpen || wantsNew} onClose={() => { modal.close(); clearNew(); setEditing(null); formik.resetForm(); }} title={editing ? "Edit product" : "Add product"} centered radius="lg" size={1020}><div className="pp-layout"><style>{PREVIEW_CSS}</style><form onSubmit={formik.handleSubmit} style={{ minWidth: 0 }}><Stack>
      <TextInput label="Product name" required maxLength={160} {...formik.getFieldProps("name")} error={formik.touched.name && formik.errors.name} />
      <div className="ai-desc-field">
        <style>{".ai-desc-field .ai-desc-btn{color:#6b7280;transition:color .2s,background .2s,box-shadow .2s,transform .2s;animation:ai-desc-blink 1.6s ease-in-out infinite}@keyframes ai-desc-blink{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(17,17,17,.28)}50%{opacity:.35;box-shadow:0 0 0 6px rgba(17,17,17,0)}}.ai-desc-field:hover .ai-desc-btn,.ai-desc-field:focus-within .ai-desc-btn{color:#fff;background:#111;box-shadow:0 0 0 4px rgba(17,17,17,.12);animation:none;opacity:1}.ai-desc-field .ai-desc-btn:hover{transform:scale(1.12)}@keyframes ai-desc-pop{40%{transform:scale(1.25) rotate(-12deg)}}@media (prefers-reduced-motion:reduce){.ai-desc-field .ai-desc-btn{animation:none!important}}"}</style>
        <Textarea label="Description" required maxLength={5000} autosize minRows={3} placeholder="Write your own description, or let the AI write one" {...formik.getFieldProps("description")} error={formik.touched.description && formik.errors.description} />
        <Group justify="flex-end"><Tooltip label={formik.values.description.trim() ? "Rewrite with AI" : "Write with AI"} withArrow><ActionIcon className="ai-desc-btn" variant="subtle" color="gray" size="sm" mt={4} loading={writeState.isLoading} onClick={writeWithAi} aria-label="Write description with AI"><Sparkles size={15} /></ActionIcon></Tooltip></Group>
      </div>
      <SimpleGrid cols={2}><NumberInput label="Price" min={0} decimalScale={2} required value={formik.values.price} onChange={(value) => formik.setFieldValue("price", value)} error={formik.touched.price && formik.errors.price} /><NumberInput label="Stock" min={0} allowDecimal={false} required value={formik.values.stock} onChange={(value) => formik.setFieldValue("stock", value)} error={formik.touched.stock && formik.errors.stock} /></SimpleGrid>
      <Select label="Category" description="Choose the department this product belongs to." required searchable data={[...new Set([...productCategories, ...categories.filter((category) => category.isActive).map((category) => category.name)])].map((name) => ({ value: name, label: name }))} value={formik.values.category || null} onChange={(value) => formik.setFieldValue("category", value || "")} error={formik.touched.category && formik.errors.category} />
      <ColorPicker value={formik.values.color} onChange={(value) => formik.setFieldValue("color", value)} />
      <SizePicker value={formik.values.size} onChange={(value) => formik.setFieldValue("size", value)} />
      <ProductImageDropzone workspaceId={workspace._id} images={formik.values.images} onChange={(images) => formik.setFieldValue("images", images)} />
      {formik.status && <ErrorAlert message={formik.status} />}
      <Button type="submit" color="dark" loading={createState.isLoading || updateState.isLoading || formik.isSubmitting}>{editing ? "Save changes" : "Create product"}</Button>
    </Stack></form><ProductPreview values={{ ...formik.values, image: formik.values.images[0] || "" }} /></div></Modal>
    <Modal opened={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : "Order details"} centered size="lg" radius="lg">
      {selectedOrder && <Stack gap="md"><Group justify="space-between"><Text c="dimmed" size="sm">{formatDate(selectedOrder.createdAt)}</Text><Badge color={selectedOrder.orderStatus === "cancelled" ? "red" : selectedOrder.orderStatus === "delivered" ? "teal" : "violet"}>{selectedOrder.orderStatus}</Badge></Group><Paper withBorder p="sm" radius="md"><Text fw={600}>{selectedOrder.shippingAddress?.fullName}</Text><Text size="sm" c="dimmed">{selectedOrder.shippingAddress?.phone}</Text><Text size="sm" mt="xs">{selectedOrder.shippingAddress?.addressLine}, {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} {selectedOrder.shippingAddress?.pincode}</Text></Paper><Table><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Qty</Table.Th><Table.Th>Price</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{(selectedOrder.items || []).map((item, index) => <Table.Tr key={`${item.product}-${index}`}><Table.Td><Text size="sm">{item.productName}</Text>{(item.color || item.size) && <Text size="xs" c="dimmed">{[item.color, item.size].filter(Boolean).join(" · ")}</Text>}</Table.Td><Table.Td>{item.quantity}</Table.Td><Table.Td>{formatPrice(item.subtotal)}</Table.Td></Table.Tr>)}</Table.Tbody></Table><Group justify="space-between"><Text>Payment: {selectedOrder.paymentMethod} · {selectedOrder.paymentStatus}</Text><Text fw={700}>{formatPrice(selectedOrder.totalAmount)}</Text></Group></Stack>}
    </Modal>
  </Stack>;
}

function CategoriesPanel({ workspaceId, categories, onSelect }) {
  const [modalOpen, modal] = useDisclosure(false);
  const [editing, setEditing] = useState(null);
  const [createCategory, createState] = useCreateWorkspaceCategoryMutation();
  const [updateCategory, updateState] = useUpdateWorkspaceCategoryMutation();
  const [deleteCategory] = useDeleteWorkspaceCategoryMutation();
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: { name: editing?.name || "", slug: editing?.slug || "", description: editing?.description || "", image: editing?.image || "", isActive: editing?.isActive ?? true },
    validate: (values) => {
      const errors = {};
      if (!values.name.trim()) errors.name = "Category name is required.";
      if (values.name.trim().length > 100) errors.name = "Use 100 characters or fewer.";
      if (values.slug.trim().length > 120) errors.slug = "Use 120 characters or fewer.";
      if (values.description.length > 500) errors.description = "Use 500 characters or fewer.";
      if (values.image && !/^https?:\/\//i.test(values.image)) errors.image = "Enter a valid image URL.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      const payload = { workspaceId, ...values, name: values.name.trim(), slug: values.slug.trim(), description: values.description.trim(), image: values.image.trim() };
      try {
        if (editing) await updateCategory({ ...payload, categoryId: editing._id }).unwrap();
        else await createCategory(payload).unwrap();
        toast.success(editing ? "Category updated." : "Category created.");
        modal.close(); setEditing(null); actions.resetForm();
      } catch (error) { actions.setStatus(error?.data?.message || "Unable to save this category."); }
    },
  });
  const openCreate = () => { setEditing(null); formik.resetForm(); modal.open(); };
  const openEdit = (category) => { setEditing(category); modal.open(); };
  const remove = async (category) => {
    if (!window.confirm(`Delete the ${category.name} category?`)) return;
    try { await deleteCategory({ workspaceId, categoryId: category._id }).unwrap(); toast.success("Category deleted."); }
    catch (error) { toast.error(error?.data?.message || "Unable to delete this category."); }
  };
  return <>
    <CategoriesView categories={categories} onAdd={openCreate} onEdit={openEdit} onRemove={remove} onSelect={onSelect} />
    <Modal opened={modalOpen} onClose={() => { modal.close(); setEditing(null); formik.resetForm(); }} title={editing ? "Edit category" : "Create category"} centered radius="lg">
      <form onSubmit={formik.handleSubmit}><Stack>
        <TextInput label="Name" required maxLength={100} {...formik.getFieldProps("name")} error={formik.touched.name && formik.errors.name} />
        <TextInput label="Slug" description="Optional. Generated from the name when empty." maxLength={120} {...formik.getFieldProps("slug")} error={formik.touched.slug && formik.errors.slug} />
        <Textarea label="Description" maxLength={500} autosize minRows={2} {...formik.getFieldProps("description")} error={formik.touched.description && formik.errors.description} />
        <TextInput label="Image URL" type="url" {...formik.getFieldProps("image")} error={formik.touched.image && formik.errors.image} />
        <Switch label="Category is active" checked={formik.values.isActive} onChange={(event) => formik.setFieldValue("isActive", event.currentTarget.checked)} />
        {formik.status && <ErrorAlert message={formik.status} />}
        <Button type="submit" color="dark" loading={createState.isLoading || updateState.isLoading || formik.isSubmitting}>{editing ? "Save category" : "Create category"}</Button>
      </Stack></form>
    </Modal>
  </>;
}

function InventoryTable({ products, onUpdate, busy }) {
  if (!products.length) return <EmptyPanel title="No inventory yet" detail="Products added to this workspace will appear here." icon={Warehouse} />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={600}><Table><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Category</Table.Th><Table.Th>Stock on hand</Table.Th><Table.Th>Update</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{products.map((product) => <InventoryRow key={product._id} product={product} onUpdate={onUpdate} busy={busy} />)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function InventoryRow({ product, onUpdate, busy }) {
  const formik = useFormik({ initialValues: { stock: Number(product.stock) || 0 }, enableReinitialize: true, validate: (values) => Number.isInteger(Number(values.stock)) && Number(values.stock) >= 0 ? {} : { stock: "Enter a whole number of units." }, onSubmit: (values) => onUpdate(product, Number(values.stock)) });
  return <Table.Tr><Table.Td><Group gap="sm" wrap="nowrap"><Thumb product={product} /><Text size="sm" fw={600}>{product.name}</Text></Group></Table.Td><Table.Td>{categoryName(product)}</Table.Td><Table.Td><NumberInput aria-label={`${product.name} stock`} min={0} allowDecimal={false} w={120} value={formik.values.stock} onChange={(value) => formik.setFieldValue("stock", value)} error={formik.touched.stock && formik.errors.stock} /></Table.Td><Table.Td><Button size="xs" variant="light" color="dark" loading={busy || formik.isSubmitting} disabled={Number(formik.values.stock) === (Number(product.stock) || 0)} onClick={() => formik.submitForm()}>Save stock</Button></Table.Td></Table.Tr>;
}

const riderLabel = (rider) => `${rider.fullName || rider.userId?.fullName || "Rider"} · ${rider.availability || "offline"}`;

function AssignRiderCell({ order, delivery, riders, loading, busy, onAssign, unavailable }) {
  if (unavailable) return <Text size="xs" c="dimmed">Delivery isn't in your plan</Text>;
  if (!delivery) return <Text size="xs" c="dimmed">{order.orderStatus === "cancelled" ? "Cancelled" : "Confirm order first"}</Text>;
  if (delivery.deliveryMode && delivery.deliveryMode !== "own") return <Text size="xs" c="dimmed">Courier partner</Text>;
  if (delivery.assignedTo) return <div><Text size="sm" fw={600}>{delivery.assignedTo.fullName || "Rider"}</Text><Badge size="xs" variant="light" color={delivery.status === "delivered" ? "teal" : "violet"}>{String(delivery.status).replaceAll("_", " ")}</Badge></div>;
  const data = riders.map((rider) => ({ value: rider._id, label: riderLabel(rider), disabled: rider.availability !== "online" }));
  return <Select aria-label={`Assign rider for ${order.orderNumber}`} placeholder={loading ? "Loading riders…" : "Assign rider"} data={data} value={null} onChange={(riderId) => riderId && onAssign(delivery, riderId)} disabled={busy || loading} searchable nothingFoundMessage="No active riders" w={190} size="xs" />;
}

function CustomersTable({ customers }) {
  if (!customers.length) return <EmptyPanel title="No customers yet" detail="Customer contacts will be available after the first order." icon={Users} />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={680}><Table><Table.Thead><Table.Tr><Table.Th>Customer</Table.Th><Table.Th>Contact</Table.Th><Table.Th>Orders</Table.Th><Table.Th>Order value</Table.Th><Table.Th>Latest order</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{customers.map((customer, index) => <Table.Tr key={customer._id || customer.email || index}><Table.Td><Text size="sm" fw={600}>{customer.name}</Text></Table.Td><Table.Td><Text size="sm">{customer.email}</Text><Text size="xs" c="dimmed">{customer.phone}</Text></Table.Td><Table.Td>{customer.orders}</Table.Td><Table.Td>{formatPrice(customer.spent)}</Table.Td><Table.Td>{formatDate(customer.latest)}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function ReviewsTable({ reviews }) {
  if (!reviews.length) return <EmptyPanel title="No reviews yet" detail="Customer reviews for this workspace will appear here." icon={Star} />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={700}><Table><Table.Thead><Table.Tr><Table.Th>Customer</Table.Th><Table.Th>Product</Table.Th><Table.Th>Rating</Table.Th><Table.Th>Review</Table.Th><Table.Th>Status</Table.Th><Table.Th>Date</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{reviews.map((review) => <Table.Tr key={review._id}><Table.Td>{review.user?.fullName || "Customer"}</Table.Td><Table.Td>{review.product?.name || "Product"}</Table.Td><Table.Td><Group gap={4}><Star size={14} fill="#f3b845" color="#f3b845" />{review.rating}/5</Group></Table.Td><Table.Td><Text size="sm" lineClamp={2}>{review.comment || review.title}</Text></Table.Td><Table.Td><Badge color={review.isApproved ? "teal" : "yellow"} variant="light">{review.isApproved ? "Visible" : "Pending"}</Badge></Table.Td><Table.Td>{formatDate(review.createdAt)}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function PaymentsPanel({ payments }) {
  return <Stack gap="md">{!payments.length ? <EmptyPanel title="No payments yet" detail="Payment records for this workspace will appear here." icon={CircleDollarSign} /> : <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={700}><Table><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Method</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Status</Table.Th><Table.Th>Date</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{payments.map((payment) => <Table.Tr key={payment._id}><Table.Td>{payment.order?.orderNumber || "—"}</Table.Td><Table.Td>{payment.user?.fullName || payment.user?.email || "Customer"}</Table.Td><Table.Td>{payment.paymentMethod}</Table.Td><Table.Td>{formatPrice(payment.amount)}</Table.Td><Table.Td><Badge variant="light" color={payment.paymentStatus === "success" ? "teal" : payment.paymentStatus === "failed" ? "red" : "gray"}>{payment.paymentStatus}</Badge></Table.Td><Table.Td>{formatDate(payment.createdAt)}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>}</Stack>;
}

function EmptyPanel({ title, detail, icon: Icon = Package }) {
  return <Paper withBorder radius="md" p="xl"><Stack align="center" ta="center" gap="sm">{createElement(Icon, { size: 26, color: "#85868c" })}<Text fw={600}>{title}</Text><Text size="sm" c="dimmed">{detail}</Text></Stack></Paper>;
}

function productImageUrl(product) {
  const value = product.image || product.images?.[0] || product.colorImages?.[0]?.images?.[0] || "";
  if (!value) return "";
  return /^(https?:|data:|blob:)/i.test(value) ? value : `${apiBaseUrl.replace(/\/api\/?$/, "")}${value.startsWith("/") ? "" : "/"}${value}`;
}
function Thumb({ product }) {
  const url = productImageUrl(product);
  return <span className="kk-thumb">{url ? <img src={url} alt="" loading="lazy" /> : <Package size={16} />}</span>;
}
function categoryName(product) { return typeof product.category === "object" ? product.category?.name || "—" : product.category || "—"; }
function formatDate(date) { return date ? new Date(date).toLocaleDateString() : "—"; }
