import { useMemo, useState } from "react";
import { createElement } from "react";
import { useFormik } from "formik";
import { Badge, Button, Group, Modal, NumberInput, Pagination, Paper, Select, SimpleGrid, Stack, Table, Text, TextInput, Textarea, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { CircleDollarSign, Package, Plus, Star, Users, Warehouse } from "lucide-react";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { formatPrice } from "../../components/product/productOptions";
import { useGetWorkspaceProductsQuery } from "../../redux/auth/productApi";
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
const emptyProducts = [];
const emptyRows = [];

export default function AdminSection({ section, workspace, workspaces = [], onWorkspaceChange }) {
  const [search, setSearch] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const productsQuery = useGetWorkspaceProductsQuery({ workspaceId: workspace?._id, page: productPage, limit: 50, search }, { skip: !workspace?._id || !["products", "inventory"].includes(section) });
  const ordersQuery = useGetWorkspaceOrdersQuery({ workspaceId: workspace?._id, page: orderPage, limit: 100 }, { skip: !workspace?._id || !["orders", "customers"].includes(section) });
  const reviewsQuery = useGetWorkspaceReviewsQuery(workspace?._id, { skip: !workspace?._id || section !== "reviews" });
  const paymentsQuery = useGetWorkspacePaymentsQuery(workspace?._id, { skip: !workspace?._id || section !== "payments" });
  const statsQuery = useGetPaymentStatsQuery(undefined, { skip: section !== "payments" });
  const [createProduct, createState] = useCreateWorkspaceProductMutation();
  const [updateProduct, updateState] = useUpdateWorkspaceProductMutation();
  const [deleteProduct] = useDeleteWorkspaceProductMutation();
  const [updateOrder, orderState] = useUpdateOrderStatusMutation();
  const [modalOpen, modal] = useDisclosure(false);
  const [editing, setEditing] = useState(null);

  const products = productsQuery.currentData?.products || emptyProducts;
  const orders = ordersQuery.currentData?.data || emptyRows;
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
      const body = { name: values.name.trim(), description: values.description.trim(), price: Number(values.price), stock: Number(values.stock), category: values.category.trim(), image: values.image.trim() };
      try {
        if (editing) await updateProduct({ workspaceId: workspace._id, productId: editing._id, ...body }).unwrap();
        else await createProduct({ workspaceId: workspace._id, ...body }).unwrap();
        toast.success(editing ? "Product updated." : "Product created.");
        modal.close();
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

  const titleMap = { products: "Products", inventory: "Inventory", orders: "Orders", customers: "Customers", reviews: "Reviews", payments: "Payments" };
  const captionMap = { products: "Add and manage the products in your workspace.", inventory: "Monitor and update stock levels for your products.", orders: "Review customer orders and update fulfillment status.", customers: "Customer details are summarized from orders in this workspace.", reviews: "Read customer feedback for products in this workspace.", payments: "Payment activity and collection summary for your workspace." };
  if (!workspace) return <Paper withBorder p="xl"><Stack align="center"><Package size={28} /><Title order={3}>Create a workspace to continue</Title><Text c="dimmed">Admin tools are scoped to a workspace. Create one from the dashboard first.</Text></Stack></Paper>;

  const sectionQuery = { products: productsQuery, inventory: productsQuery, orders: ordersQuery, customers: ordersQuery, reviews: reviewsQuery, payments: paymentsQuery }[section];
  return <Stack gap="lg">
    <Group justify="space-between" align="flex-end" wrap="wrap"><div><Text className="admin-eyebrow">{workspace.name} · WORKSPACE</Text><Title order={1} className="admin-heading">{titleMap[section] || "Dashboard"}</Title><Text size="sm" c="dimmed">{captionMap[section]}</Text></div>
      <Group>{workspaces.length > 1 && <Select aria-label="Select workspace" data={workspaces.map((item) => ({ value: item._id, label: item.name }))} value={workspace._id} onChange={onWorkspaceChange} w={190} />}{(["products", "inventory"].includes(section)) && <><TextInput placeholder="Search products" value={search} onChange={(event) => { setSearch(event?.currentTarget?.value || ""); setProductPage(1); }} leftSection={<Package size={15} />} /><Button color="dark" leftSection={<Plus size={16} />} onClick={openCreate}>Add product</Button></>}</Group>
    </Group>
    {sectionQuery?.isLoading ? <LoadingState label={`Loading ${titleMap[section].toLowerCase()}`} /> : sectionQuery?.isError ? <ErrorAlert title={`${titleMap[section]} could not load`} onRetry={sectionQuery.refetch} /> : <>
      {section === "products" && <><ProductsTable products={products} onEdit={openEdit} onRemove={removeProduct} />{(productsQuery.currentData?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {productPage} of {productsQuery.currentData.totalPages} · {productsQuery.currentData.totalProducts} products</Text><Pagination value={productPage} onChange={setProductPage} total={productsQuery.currentData.totalPages} size="sm" /></Group>}</>}
      {section === "inventory" && <><InventoryTable products={products} onUpdate={(product, stock) => updateProduct({ workspaceId: workspace._id, productId: product._id, stock }).unwrap().then(() => toast.success("Stock updated.")).catch((error) => toast.error(error?.data?.message || "Unable to update stock."))} busy={updateState.isLoading} />{(productsQuery.currentData?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {productPage} of {productsQuery.currentData.totalPages} · {productsQuery.currentData.totalProducts} products</Text><Pagination value={productPage} onChange={setProductPage} total={productsQuery.currentData.totalPages} size="sm" /></Group>}</>}
      {section === "orders" && <><OrdersTable orders={orders} onStatus={changeOrder} busy={orderState.isLoading} />{(ordersQuery.currentData?.pagination?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {orderPage} of {ordersQuery.currentData.pagination.totalPages} · {ordersQuery.currentData.pagination.total} orders</Text><Pagination value={orderPage} onChange={setOrderPage} total={ordersQuery.currentData.pagination.totalPages} size="sm" /></Group>}</>}
      {section === "customers" && <><CustomersTable customers={customers} />{(ordersQuery.currentData?.pagination?.totalPages || 1) > 1 && <Group justify="space-between"><Text size="xs" c="dimmed">Page {orderPage} of {ordersQuery.currentData.pagination.totalPages} · customers from orders</Text><Pagination value={orderPage} onChange={setOrderPage} total={ordersQuery.currentData.pagination.totalPages} size="sm" /></Group>}</>}
      {section === "reviews" && <ReviewsTable reviews={reviews} />}
      {section === "payments" && <PaymentsPanel payments={payments} stats={paymentStats} statsLoading={statsQuery.isLoading} />}
    </>}
    <Modal opened={modalOpen} onClose={() => { modal.close(); setEditing(null); formik.resetForm(); }} title={editing ? "Edit product" : "Add product"} centered radius="lg"><form onSubmit={formik.handleSubmit}><Stack>
      <TextInput label="Product name" required maxLength={160} {...formik.getFieldProps("name")} error={formik.touched.name && formik.errors.name} />
      <Textarea label="Description" required maxLength={5000} autosize minRows={3} {...formik.getFieldProps("description")} error={formik.touched.description && formik.errors.description} />
      <SimpleGrid cols={2}><NumberInput label="Price" min={0} decimalScale={2} required value={formik.values.price} onChange={(value) => formik.setFieldValue("price", value)} error={formik.touched.price && formik.errors.price} /><NumberInput label="Stock" min={0} allowDecimal={false} required value={formik.values.stock} onChange={(value) => formik.setFieldValue("stock", value)} error={formik.touched.stock && formik.errors.stock} /></SimpleGrid>
      <TextInput label="Category" description="Enter the category label used in your catalogue." required maxLength={100} {...formik.getFieldProps("category")} error={formik.touched.category && formik.errors.category} />
      <TextInput label="Image URL" type="url" {...formik.getFieldProps("image")} error={formik.touched.image && formik.errors.image} />
      {formik.status && <ErrorAlert message={formik.status} />}
      <Button type="submit" color="dark" loading={createState.isLoading || updateState.isLoading || formik.isSubmitting}>{editing ? "Save changes" : "Create product"}</Button>
    </Stack></form></Modal>
  </Stack>;
}

function ProductsTable({ products, onEdit, onRemove }) {
  if (!products.length) return <EmptyPanel title="No products found" detail="Add your first product to this workspace." />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={720}><Table highlightOnHover><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Category</Table.Th><Table.Th>Price</Table.Th><Table.Th>Stock</Table.Th><Table.Th>Availability</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{products.map((product) => <Table.Tr key={product._id}><Table.Td><Text size="sm" fw={600}>{product.name}</Text></Table.Td><Table.Td>{categoryName(product)}</Table.Td><Table.Td>{formatPrice(product.price)}</Table.Td><Table.Td>{product.stock ?? 0}</Table.Td><Table.Td><Badge color={Number(product.stock) > 0 ? "teal" : "red"} variant="light">{Number(product.stock) > 0 ? "In stock" : "Out of stock"}</Badge></Table.Td><Table.Td><Group gap="xs" wrap="nowrap"><Button size="xs" variant="light" color="dark" onClick={() => onEdit(product)}>Edit</Button><Button size="xs" variant="subtle" color="red" onClick={() => onRemove(product)}>Deactivate</Button></Group></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function InventoryTable({ products, onUpdate, busy }) {
  if (!products.length) return <EmptyPanel title="No inventory yet" detail="Products added to this workspace will appear here." icon={Warehouse} />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={600}><Table><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Category</Table.Th><Table.Th>Stock on hand</Table.Th><Table.Th>Update</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{products.map((product) => <InventoryRow key={product._id} product={product} onUpdate={onUpdate} busy={busy} />)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
}

function InventoryRow({ product, onUpdate, busy }) {
  const formik = useFormik({ initialValues: { stock: Number(product.stock) || 0 }, enableReinitialize: true, validate: (values) => Number.isInteger(Number(values.stock)) && Number(values.stock) >= 0 ? {} : { stock: "Enter a whole number of units." }, onSubmit: (values) => onUpdate(product, Number(values.stock)) });
  return <Table.Tr><Table.Td><Text size="sm" fw={600}>{product.name}</Text></Table.Td><Table.Td>{categoryName(product)}</Table.Td><Table.Td><NumberInput aria-label={`${product.name} stock`} min={0} allowDecimal={false} w={120} value={formik.values.stock} onChange={(value) => formik.setFieldValue("stock", value)} error={formik.touched.stock && formik.errors.stock} /></Table.Td><Table.Td><Button size="xs" variant="light" color="dark" loading={busy || formik.isSubmitting} disabled={Number(formik.values.stock) === (Number(product.stock) || 0)} onClick={() => formik.submitForm()}>Save stock</Button></Table.Td></Table.Tr>;
}

function OrdersTable({ orders, onStatus, busy }) {
  if (!orders.length) return <EmptyPanel title="No orders yet" detail="Orders placed for this workspace will appear here." />;
  return <Paper withBorder radius="md" p="md"><Table.ScrollContainer minWidth={820}><Table><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Placed</Table.Th><Table.Th>Total</Table.Th><Table.Th>Payment</Table.Th><Table.Th>Fulfillment</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{orders.map((order) => <Table.Tr key={order._id}><Table.Td><Text size="sm" fw={600}>{order.orderNumber}</Text></Table.Td><Table.Td><Text size="sm">{order.user?.fullName || order.shippingAddress?.fullName || "Customer"}</Text><Text size="xs" c="dimmed">{order.user?.email || order.shippingAddress?.phone}</Text></Table.Td><Table.Td>{formatDate(order.createdAt)}</Table.Td><Table.Td>{formatPrice(order.totalAmount)}</Table.Td><Table.Td><Badge variant="light" color={order.paymentStatus === "paid" ? "teal" : "gray"}>{order.paymentStatus}</Badge></Table.Td><Table.Td><Select aria-label={`Status for ${order.orderNumber}`} data={order.orderStatus === "pending" ? [{ value: "pending", label: "pending", disabled: true }, ...orderStatuses] : orderStatuses} value={order.orderStatus} onChange={(value) => onStatus(order, value)} disabled={busy || ["delivered", "cancelled"].includes(order.orderStatus)} w={140} size="xs" /></Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></Paper>;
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

function categoryName(product) { return typeof product.category === "object" ? product.category?.name || "—" : product.category || "—"; }
function formatDate(date) { return date ? new Date(date).toLocaleDateString() : "—"; }
