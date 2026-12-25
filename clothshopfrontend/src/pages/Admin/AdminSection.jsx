import { useMemo, useState } from "react";
import { createElement } from "react";
import { useFormik } from "formik";
import { ActionIcon, Badge, Button, Group, Modal, NumberInput, Pagination, Paper, Select, SimpleGrid, Stack, Switch, Table, TagsInput, Text, TextInput, Textarea, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { CircleDollarSign, Package, Pencil, Plus, Star, Tags, Trash2, Users, Warehouse } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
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
  const [updateProduct, updateState] = useUpdateWorkspaceProductMutation();
  const [deleteProduct] = useDeleteWorkspaceProductMutation();
  const [updateOrder, orderState] = useUpdateOrderStatusMutation();
  const [modalOpen, modal] = useDisclosure(false);
  const [editing, setEditing] = useState(null);
  // /admin/products?new=1 (sidebar: Add New Product) opens the add form.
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
      stock: editing?.stock ?? "", category: editing?.category?._id || editing?.category || "", image: editing?.image || editing?.images?.[0] || "",
      color: Array.isArray(editing?.color) ? editing.color : [], size: Array.isArray(editing?.size) ? editing.size : [],
    },
    validate: (values) => {
      const errors = {};
      if (!values.name.trim()) errors.name = "Product name is required.";
      if (!values.description.trim()) errors.description = "Description is required.";
      if (!values.category.trim()) errors.category = "Category is required.";
      if (values.price === "" || !Number.isFinite(Number(values.price)) || Number(values.price) < 0) errors.price = "Enter a valid price.";
      if (values.stock === "" || !Number.isInteger(Number(values.stock)) || Number(values.stock) < 0) errors.stock = "Enter a whole number of units.";
      if (values.image && !/^https?:\/\//i.test(values.image)) errors.image = "Enter a valid image URL.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      const body = { name: values.name.trim(), description: values.description.trim(), price: Number(values.price), stock: Number(values.stock), category: values.category.trim(), image: values.image.trim(), color: values.color, size: values.size };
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
  const changeOrder = async (order, status) => {
    if (!status || status === order.orderStatus) return;
    try { await updateOrder({ orderId: order._id, status }).unwrap(); toast.success("Order status updated."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update this order."); }
  };

  const titleMap = { products: "Products", categories: "Categories", inventory: "Inventory", orders: "Orders", customers: "Customers", reviews: "Reviews", payments: "Payments" };
  const captionMap = { products: "Add and manage the products in your workspace.", categories: "Browse the product categories used in your workspace.", inventory: "Monitor and update stock levels for your products.", orders: "Review customer orders and update fulfillment status.", customers: "Customer details are summarized from orders in this workspace.", reviews: "Read customer feedback for products in this workspace.", payments: "Payment activity and collection summary for your workspace." };
  if (!workspace) return <Paper withBorder p="xl"><Stack align="center"><Package size={28} /><Title order={3}>Create a workspace to continue</Title><Text c="dimmed">Admin tools are scoped to a workspace. Create one from the dashboard first.</Text></Stack></Paper>;

  const sectionQuery = { products: productsQuery, categories: categoryQuery, inventory: productsQuery, orders: ordersQuery, customers: ordersQuery, reviews: reviewsQuery, payments: paymentsQuery }[section];
  return <Stack gap="lg">
    <Group justify="space-between" align="flex-end" wrap="wrap"><div><Text className="admin-eyebrow">{workspace.name} · WORKSPACE</Text><Title order={1} className="admin-heading">{titleMap[section] || "Dashboard"}</Title><Text size="sm" c="dimmed">{captionMap[section]}</Text></div>
      <Group>{section === "orders" && <><TextInput placeholder="Search orders or customers" value={orderSearch} onChange={(event) => setOrderSearch(event.currentTarget.value)} leftSection={<Package size={15} />} /><Select aria-label="Filter orders by status" placeholder="All statuses" clearable data={["pending", ...orderStatuses].map((status) => ({ value: status, label: status }))} value={orderStatus || null} onChange={(value) => { setOrderStatus(value || ""); setOrderPage(1); }} w={155} /></>}{(["products", "inventory"].includes(section)) && <><TextInput placeholder="Search products" value={search} onChange={(event) => { setSearch(event?.currentTarget?.value || ""); setProductPage(1); }} leftSection={<Package size={15} />} /><Button color="dark" leftSection={<Plus size={16} />} onClick={openCreate}>Add product</Button></>}</Group>
    </Group>
    {sectionQuery?.isLoading ? <LoadingState label={`Loading ${titleMap[section].toLowerCase()}`} /> : sectionQuery?.isError ? <ErrorAlert title={`${titleMap[section]} could not load`} onRetry={sectionQuery.refetch} /> : <>
      {section === "products" && <>{categoryFilter && <Group justify="space-between"><Text size="sm" c="dimmed">Category: {categoryFilter}</Text><Button size="xs" variant="subtle" onClick={() => navigate("/admin/products")}>Clear category</Button></Group>}<ProductsTable products={visibleProducts} onEdit={openEdit} onRemove={removeProduct} />{(productsQuery.currentData?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {productPage} of {productsQuery.currentData.totalPages} · {productsQuery.currentData.totalProducts} products</Text><Pagination value={productPage} onChange={setProductPage} total={productsQuery.currentData.totalPages} size="sm" /></Group>}</>}
      {section === "categories" && <CategoriesPanel workspaceId={workspace._id} categories={categories} onSelect={(name) => navigate(`/admin/products?category=${encodeURIComponent(name)}`)} />}
      {section === "inventory" && <><InventoryTable products={products} onUpdate={(product, stock) => updateProduct({ workspaceId: workspace._id, productId: product._id, stock }).unwrap().then(() => toast.success("Stock updated.")).catch((error) => toast.error(error?.data?.message || "Unable to update stock."))} busy={updateState.isLoading} />{(productsQuery.currentData?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {productPage} of {productsQuery.currentData.totalPages} · {productsQuery.currentData.totalProducts} products</Text><Pagination value={productPage} onChange={setProductPage} total={productsQuery.currentData.totalPages} size="sm" /></Group>}</>}
      {section === "orders" && <><OrdersTable orders={visibleOrders} onStatus={changeOrder} onView={setSelectedOrder} busy={orderState.isLoading} deliveries={deliveriesQuery.currentData?.data || emptyRows} riders={ridersQuery.currentData?.data || emptyRows} ridersLoading={ridersQuery.isLoading} deliveryUnavailable={ridersQuery.isError || deliveriesQuery.isError} assigning={assignState.isLoading} onAssign={(delivery, deliveryBoyId) => assignDelivery({ workspaceId: workspace._id, deliveryId: delivery._id, deliveryBoyId }).unwrap().then(() => toast.success("Delivery assigned.")).catch((error) => toast.error(error?.data?.message || "Could not assign this delivery."))} />{(ordersQuery.currentData?.pagination?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {orderPage} of {ordersQuery.currentData.pagination.totalPages} · {ordersQuery.currentData.pagination.total} orders</Text><Pagination value={orderPage} onChange={setOrderPage} total={ordersQuery.currentData.pagination.totalPages} size="sm" /></Group>}</>}
      {section === "customers" && <><CustomersTable customers={customers} />{(ordersQuery.currentData?.pagination?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {orderPage} of {ordersQuery.currentData.pagination.totalPages} · customers from orders</Text><Pagination value={orderPage} onChange={setOrderPage} total={ordersQuery.currentData.pagination.totalPages} size="sm" /></Group>}</>}
      {section === "reviews" && <ReviewsTable reviews={reviews} />}
      {section === "payments" && <PaymentsPanel payments={payments} stats={paymentStats} statsLoading={statsQuery.isLoading} />}
    </>}
    <Modal opened={modalOpen || wantsNew} onClose={() => { modal.close(); clearNew(); setEditing(null); formik.resetForm(); }} title={editing ? "Edit product" : "Add product"} centered radius="lg"><form onSubmit={formik.handleSubmit}><Stack>
      <TextInput label="Product name" required maxLength={160} {...formik.getFieldProps("name")} error={formik.touched.name && formik.errors.name} />
      <Textarea label="Description" required maxLength={5000} autosize minRows={3} {...formik.getFieldProps("description")} error={formik.touched.description && formik.errors.description} />
      <SimpleGrid cols={2}><NumberInput label="Price" min={0} decimalScale={2} required value={formik.values.price} onChange={(value) => formik.setFieldValue("price", value)} error={formik.touched.price && formik.errors.price} /><NumberInput label="Stock" min={0} allowDecimal={false} required value={formik.values.stock} onChange={(value) => formik.setFieldValue("stock", value)} error={formik.touched.stock && formik.errors.stock} /></SimpleGrid>
      <Select label="Category" description="Choose the department this product belongs to." required searchable data={[...new Set([...productCategories, ...categories.filter((category) => category.isActive).map((category) => category.name)])].map((name) => ({ value: name, label: name }))} value={formik.values.category || null} onChange={(value) => formik.setFieldValue("category", value || "")} error={formik.touched.category && formik.errors.category} />
      <SimpleGrid cols={{ base: 1, sm: 2 }}><TagsInput label="Colors" placeholder="Type a color and press Enter" value={formik.values.color} onChange={(value) => formik.setFieldValue("color", value)} description="Add all available colors." /><TagsInput label="Sizes" placeholder="Type a size and press Enter" value={formik.values.size} onChange={(value) => formik.setFieldValue("size", value)} description="Add available sizes, e.g. S, M, L, XL." /></SimpleGrid>
      <TextInput label="Image URL" type="url" {...formik.getFieldProps("image")} error={formik.touched.image && formik.errors.image} />
      {formik.status && <ErrorAlert message={formik.status} />}
      <Button type="submit" color="dark" loading={createState.isLoading || updateState.isLoading || formik.isSubmitting}>{editing ? "Save changes" : "Create product"}</Button>
    </Stack></form></Modal>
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
    <Group justify="space-between"><Text size="sm" c="dimmed">Create and manage workspace categories. Categories with products cannot be deleted.</Text><Button color="dark" leftSection={<Plus size={16} />} onClick={openCreate}>Add category</Button></Group>
    {!categories.length ? <EmptyPanel title="No categories yet" detail="Create your first category, then assign products to it." icon={Tags} /> : <SimpleGrid cols={{ base: 1, xs: 2, md: 3, xl: 4 }} spacing="lg">{categories.map((category) => <Paper key={category._id || category.slug} className="kk-category-card" withBorder radius="lg" p="lg"><span className="kk-category-icon"><Tags size={30} /></span><Text fw={650} size="lg" ta="center" lineClamp={1}>{category.name}</Text><Text size="sm" c="dimmed" ta="center">{category.productCount || 0} Products · {Number(category.stock || 0).toLocaleString()} units</Text><Badge color={category.isActive ? "teal" : "gray"} variant="light">{category.isActive ? "Active" : "Inactive"}</Badge><Group gap={6} justify="center" mt="xs"><Button size="compact-sm" variant="light" color="dark" onClick={() => onSelect(category.name)}>Products</Button>{category._id && <><ActionIcon variant="subtle" color="dark" aria-label={`Edit ${category.name}`} title="Edit" onClick={() => openEdit(category)}><Pencil size={16} /></ActionIcon><ActionIcon variant="subtle" color="red" aria-label={`Delete ${category.name}`} title="Delete" onClick={() => remove(category)}><Trash2 size={16} /></ActionIcon></>}</Group></Paper>)}</SimpleGrid>}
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

function ProductsTable({ products, onEdit, onRemove }) {
  if (!products.length) return <EmptyPanel title="No products found" detail="Add your first product to this workspace." />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={720}><Table highlightOnHover><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Category</Table.Th><Table.Th>Price</Table.Th><Table.Th>Stock</Table.Th><Table.Th>Availability</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{products.map((product) => <Table.Tr key={product._id}><Table.Td><Group gap="sm" wrap="nowrap"><Thumb product={product} /><Text size="sm" fw={600}>{product.name}</Text></Group></Table.Td><Table.Td>{categoryName(product)}</Table.Td><Table.Td fw={600}>{formatPrice(product.price)}</Table.Td><Table.Td>{product.stock ?? 0}</Table.Td><Table.Td><Badge color={Number(product.stock) > 0 ? "teal" : "red"} variant="light">{Number(product.stock) > 0 ? "In stock" : "Out of stock"}</Badge></Table.Td><Table.Td><Group gap={6} wrap="nowrap"><ActionIcon variant="subtle" color="dark" aria-label={`Edit ${product.name}`} title="Edit" onClick={() => onEdit(product)}><Pencil size={16} /></ActionIcon><ActionIcon variant="subtle" color="red" aria-label={`Deactivate ${product.name}`} title="Deactivate" onClick={() => onRemove(product)}><Trash2 size={16} /></ActionIcon></Group></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function InventoryTable({ products, onUpdate, busy }) {
  if (!products.length) return <EmptyPanel title="No inventory yet" detail="Products added to this workspace will appear here." icon={Warehouse} />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={600}><Table><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Category</Table.Th><Table.Th>Stock on hand</Table.Th><Table.Th>Update</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{products.map((product) => <InventoryRow key={product._id} product={product} onUpdate={onUpdate} busy={busy} />)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function InventoryRow({ product, onUpdate, busy }) {
  const formik = useFormik({ initialValues: { stock: Number(product.stock) || 0 }, enableReinitialize: true, validate: (values) => Number.isInteger(Number(values.stock)) && Number(values.stock) >= 0 ? {} : { stock: "Enter a whole number of units." }, onSubmit: (values) => onUpdate(product, Number(values.stock)) });
  return <Table.Tr><Table.Td><Group gap="sm" wrap="nowrap"><Thumb product={product} /><Text size="sm" fw={600}>{product.name}</Text></Group></Table.Td><Table.Td>{categoryName(product)}</Table.Td><Table.Td><NumberInput aria-label={`${product.name} stock`} min={0} allowDecimal={false} w={120} value={formik.values.stock} onChange={(value) => formik.setFieldValue("stock", value)} error={formik.touched.stock && formik.errors.stock} /></Table.Td><Table.Td><Button size="xs" variant="light" color="dark" loading={busy || formik.isSubmitting} disabled={Number(formik.values.stock) === (Number(product.stock) || 0)} onClick={() => formik.submitForm()}>Save stock</Button></Table.Td></Table.Tr>;
}

function OrdersTable({ orders, onStatus, onView, busy, deliveries = emptyRows, riders = emptyRows, ridersLoading, deliveryUnavailable, assigning, onAssign }) {
  const deliveryByOrder = new Map(deliveries.map((delivery) => [String(delivery.orderId?._id || delivery.orderId), delivery]));
  if (!orders.length) return <EmptyPanel title="No orders yet" detail="Orders placed for this workspace will appear here." />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={920}><Table><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Placed</Table.Th><Table.Th>Total</Table.Th><Table.Th>Payment</Table.Th><Table.Th>Fulfillment</Table.Th><Table.Th>Assign rider</Table.Th><Table.Th>Details</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{orders.map((order) => <Table.Tr key={order._id}><Table.Td><Text size="sm" fw={600}>{order.orderNumber}</Text></Table.Td><Table.Td><Text size="sm">{order.user?.fullName || order.shippingAddress?.fullName || "Customer"}</Text><Text size="xs" c="dimmed">{order.user?.email || order.shippingAddress?.phone}</Text></Table.Td><Table.Td>{formatDate(order.createdAt)}</Table.Td><Table.Td>{formatPrice(order.totalAmount)}</Table.Td><Table.Td><Badge variant="light" color={order.paymentStatus === "success" || order.paymentStatus === "paid" ? "teal" : "gray"}>{order.paymentStatus}</Badge></Table.Td><Table.Td><Select aria-label={`Status for ${order.orderNumber}`} data={order.orderStatus === "pending" ? [{ value: "pending", label: "pending", disabled: true }, ...orderStatuses] : orderStatuses} value={order.orderStatus} onChange={(value) => onStatus(order, value)} disabled={busy || ["delivered", "cancelled"].includes(order.orderStatus)} w={140} size="xs" /></Table.Td><Table.Td><AssignRiderCell order={order} delivery={deliveryByOrder.get(String(order._id))} riders={riders} loading={ridersLoading} unavailable={deliveryUnavailable} busy={assigning} onAssign={onAssign} /></Table.Td><Table.Td><Button size="xs" variant="subtle" onClick={() => onView(order)}>View</Button></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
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

function PaymentsPanel({ payments, stats, statsLoading }) {
  const totalAmount = stats.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalTransactions = stats.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  return <Stack gap="md"><SimpleGrid cols={{ base: 1, sm: 3 }}><MetricCard title="Payment volume" value={statsLoading ? "—" : formatPrice(totalAmount)} icon={CircleDollarSign} /><MetricCard title="Transactions" value={statsLoading ? "—" : totalTransactions} icon={Package} /><MetricCard title="Payment statuses" value={statsLoading ? "—" : stats.length} icon={Star} /></SimpleGrid>
    {!payments.length ? <EmptyPanel title="No payments yet" detail="Payment records for this workspace will appear here." icon={CircleDollarSign} /> : <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={700}><Table><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Method</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Status</Table.Th><Table.Th>Date</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{payments.map((payment) => <Table.Tr key={payment._id}><Table.Td>{payment.order?.orderNumber || "—"}</Table.Td><Table.Td>{payment.user?.fullName || payment.user?.email || "Customer"}</Table.Td><Table.Td>{payment.paymentMethod}</Table.Td><Table.Td>{formatPrice(payment.amount)}</Table.Td><Table.Td><Badge variant="light" color={payment.paymentStatus === "success" ? "teal" : payment.paymentStatus === "failed" ? "red" : "gray"}>{payment.paymentStatus}</Badge></Table.Td><Table.Td>{formatDate(payment.createdAt)}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>}</Stack>;
}

function MetricCard({ title, value, icon }) {
  const Icon = icon;
  return <Paper withBorder radius="md" p="md"><Group justify="space-between"><Text size="sm" c="dimmed">{title}</Text><Icon size={18} color="#10956e" /></Group><Title order={3} mt="sm">{value}</Title></Paper>;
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
