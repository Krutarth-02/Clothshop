import { formatPrice } from "../../components/product/productOptions";
import { Anchor, Badge, Button, Divider, Group, Image, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { Package, RefreshCw, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useGetMyOrdersQuery } from "../../redux/auth/orderApi";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
const orderStatusColors = { pending: "orange", confirmed: "blue", processing: "violet", shipped: "cyan", delivered: "teal", cancelled: "red" };
const OrderHistory = () => {
  const {
    currentData,
    isLoading,
    isFetching,
    isError,
    refetch
  } = useGetMyOrdersQuery({ page: 1, limit: 100 }, { refetchOnMountOrArgChange: true });
  const orders = Array.isArray(currentData?.data) ? currentData.data : [];
  return <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <Stack gap={5}>
          <Title order={2} size={26} fw={500}>
            Order History
          </Title>
          <Text size="sm" c="dimmed">
            Review your orders, items, payment status, and totals.
          </Text>
        </Stack>
        <Button variant="default" size="xs" leftSection={<RefreshCw size={14} />} onClick={refetch} loading={isFetching}>
          Refresh
        </Button>
      </Group>
      {isError ? <ErrorAlert title="Unable to load order history" message="Please try again when your connection is available." onRetry={refetch} /> : isLoading || isFetching && !currentData ? <LoadingState label="Loading order history" minHeight={240} /> : !orders.length ? <Paper withBorder radius="md" p={{
      base: 24,
      sm: 48
    }}>
          <Stack align="center" ta="center" gap="md">
            <ThemeIcon size={64} radius="xl" variant="light" color="gray">
              <Package size={30} strokeWidth={1.4} />
            </ThemeIcon>
            <Title order={3} size={23} fw={500}>
              No orders yet
            </Title>
            <Text size="sm" c="dimmed" maw={350}>
              Your completed and in-progress purchases will appear here.
            </Text>
            <Button component={Link} to="/shop" color="dark" leftSection={<ShoppingBag size={16} />}>
              Explore the collection
            </Button>
          </Stack>
        </Paper> : orders.map(order => {
      const orderStatus = String(order.orderStatus || "pending").toLowerCase();
      const paymentStatus = String(order.paymentStatus || "pending").replaceAll("_", " ");
      const paymentColor = ["success", "paid"].includes(paymentStatus) ? "teal" : paymentStatus === "failed" ? "red" : paymentStatus.includes("refund") ? "blue" : "orange";
      const paymentMethod = String(order.paymentMethod || "").toUpperCase();
      const createdAt = new Date(order.createdAt);
      return <Paper key={order._id} withBorder radius="md" p={{
        base: 18,
        sm: 24
      }}>
              <Group justify="space-between" align="flex-start" gap="sm">
                <Stack gap={4}>
                  <Text fw={600} size="sm">
                    Order {order.orderNumber || `#${String(order._id).slice(-8).toUpperCase()}`}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {Number.isNaN(createdAt.getTime()) ? "Date unavailable" : createdAt.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
              })}
                  </Text>
                </Stack>
                <Stack gap={6} align="flex-end"><Badge color={orderStatusColors[orderStatus] || "gray"} variant="light">{orderStatus}</Badge><Badge color={paymentColor} variant="outline">Payment: {paymentStatus}</Badge></Stack>
              </Group>
              <Divider my="md" />
              <Stack gap="md">
                {Array.isArray(order.items) && order.items.length ? order.items.map((item, index) => {
            const productId = item.product?._id || item.product;
            const productName = item.productName || item.product?.name || "Product";
            const productImage = item.productImage || item.product?.image || "";
            const quantity = Number(item.quantity) || 1;
            const itemTotal = Number(item.subtotal) || (Number(item.price) || 0) * quantity;
            const options = [item.color, item.size].filter(Boolean).join(" · ");
            return <Group key={`${productId || productName}-${index}`} wrap="nowrap" gap="md">
                        <Image src={productImage || null} alt={productName} w={54} h={68} radius="sm" fit="cover" style={{
                flexShrink: 0
              }} fallbackSrc="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='54' height='68'%3E%3Crect width='100%25' height='100%25' fill='%23e6e3dc'/%3E%3C/svg%3E" />
                        <Stack gap={4} style={{
                minWidth: 0, flex: 1
              }}>
                          {productId ? <Anchor component={Link} to={`/product/${productId}`} c="var(--mantine-color-text)" size="sm" fw={500}>{productName}</Anchor> : <Text size="sm" fw={500}>{productName}</Text>}
                          {options && <Text size="xs" c="dimmed">{options}</Text>}
                          <Text size="xs" c="dimmed">Qty {quantity} · {formatPrice(Number(item.price) || 0)} each</Text>
                        </Stack>
                        <Text size="sm" fw={550}>{formatPrice(itemTotal)}</Text>
                      </Group>;
          }) : <Text size="sm" c="dimmed">
                    Item details are unavailable for this order.
                  </Text>}
              </Stack>
              <Divider my="md" />
              <Group justify="space-between" gap="md">
                <Text size="xs" c="dimmed">
                  {paymentMethod === "COD" ? "Cash on delivery" : paymentMethod || "Payment method unavailable"}
                </Text>
                <Stack gap={2} align="flex-end">
                  <Text size="xs" c="dimmed">
                    Total amount
                  </Text>
                  <Text fw={700}>{formatPrice(Number(order.totalAmount) || 0)}</Text>
                </Stack>
              </Group>
            </Paper>;
    })}
    </Stack>;
};
export default OrderHistory;
