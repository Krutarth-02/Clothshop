import { formatPrice } from "../../components/product/productOptions";
import { Anchor, Badge, Box, Button, Divider, Group, Image, Modal, Paper, Rating, Stack, Stepper, Text, TextInput, Textarea, ThemeIcon, Title } from "@mantine/core";
import { Package, RefreshCw, ShoppingBag, Star, Truck, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useCancelMyOrderMutation, useGetMyOrdersQuery, useGetOrderByIdQuery } from "../../redux/auth/orderApi";
import TrackOrderButton from "../../features/tracking/TrackOrderButton";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { useState } from "react";
import toast from "react-hot-toast";
import { useFormik } from "formik";
import { useCreateReviewMutation, useGetMyReviewsQuery } from "../../redux/auth/reviewApi";
const orderStatusColors = { pending: "orange", confirmed: "blue", processing: "violet", shipped: "cyan", delivered: "teal", cancelled: "red" };
const OrderHistory = () => {
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelCandidate, setCancelCandidate] = useState(null);
  const [reviewCandidate, setReviewCandidate] = useState(null);
  const [cancelOrder, { isLoading: isCancelling }] = useCancelMyOrderMutation();
  const [createReview, { isLoading: isSubmittingReview }] = useCreateReviewMutation();
  const { currentData: myReviewsData } = useGetMyReviewsQuery();
  const reviewedProductIds = new Set((myReviewsData?.data || []).map((review) => String(review.product?._id || review.product)));
  const detailQuery = useGetOrderByIdQuery(selectedOrder?._id, { skip: !selectedOrder?._id });
  const {
    currentData,
    isLoading,
    isFetching,
    isError,
    refetch
  } = useGetMyOrdersQuery({ page: 1, limit: 100 }, { refetchOnMountOrArgChange: true });
  const orders = Array.isArray(currentData?.data) ? currentData.data : [];
  const confirmCancel = async () => {
    if (!cancelCandidate?._id) return;
    try {
      await cancelOrder(cancelCandidate._id).unwrap();
      toast.success("Your order was cancelled.");
      setCancelCandidate(null);
      setSelectedOrder(null);
    } catch (error) {
      toast.error(error?.data?.message || "Unable to cancel this order.");
    }
  };
  const reviewForm = useFormik({
    enableReinitialize: true,
    initialValues: { rating: 5, title: "", comment: "" },
    validate: ({ rating, comment }) => {
      const errors = {};
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "Choose a rating from 1 to 5 stars.";
      if (!comment.trim()) errors.comment = "Share a short comment about this product.";
      else if (comment.trim().length > 1000) errors.comment = "Keep your review under 1000 characters.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      try {
        await createReview({ productId: reviewCandidate.productId, orderId: reviewCandidate.orderId, ...values, comment: values.comment.trim(), title: values.title.trim() }).unwrap();
        toast.success("Your verified purchase review was submitted.");
        setReviewCandidate(null);
        actions.resetForm();
      } catch (error) {
        toast.error(error?.data?.message || "Unable to submit your review.");
      }
    },
  });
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
                          {orderStatus === "delivered" && productId && (reviewedProductIds.has(String(productId)) ? <Badge w="fit-content" size="xs" variant="light" color="teal">Reviewed</Badge> : <Button size="compact-xs" variant="subtle" color="dark" leftSection={<Star size={13} />} onClick={() => setReviewCandidate({ productId, productName, orderId: order._id })}>Write a review</Button>)}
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
                  {paymentMethod === "COD" ? "Cash on delivery" : paymentMethod === "ONLINE" ? "Online payment (Stripe)" : paymentMethod || "Payment method unavailable"}
                </Text>
                <Stack gap={2} align="flex-end">
                  <Text size="xs" c="dimmed">
                    Total amount
                  </Text>
                  <Text fw={700}>{formatPrice(Number(order.totalAmount) || 0)}</Text>
                </Stack>
              </Group>
              <Group justify="flex-end" mt="md">
                <Button size="xs" variant="default" leftSection={<Truck size={14} />} onClick={() => setSelectedOrder(order)}>Track / details</Button>
                {["pending", "confirmed"].includes(orderStatus) && !["paid", "success"].includes(paymentStatus) && <Button size="xs" variant="light" color="red" leftSection={<XCircle size={14} />} onClick={() => setCancelCandidate(order)}>Cancel order</Button>}
              </Group>
            </Paper>;
    })}
    <Modal opened={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title="Order details" centered size="lg">
      {selectedOrder && (() => {
        const order = detailQuery.currentData?.data || selectedOrder;
        const steps = ["pending", "confirmed", "processing", "shipped", "delivered"];
        const activeStep = order.orderStatus === "cancelled" ? -1 : Math.max(0, steps.indexOf(String(order.orderStatus || "pending").toLowerCase()));
        return <Stack gap="md">
          {detailQuery.isError && <ErrorAlert title="Could not refresh order details" message="Showing the order information already available." onRetry={detailQuery.refetch} />}
          <Group justify="space-between"><Text fw={600}>{order.orderNumber || "Order"}</Text><Badge color={orderStatusColors[order.orderStatus] || "gray"} variant="light">{order.orderStatus}</Badge></Group>
          {order.orderStatus === "cancelled" ? <Badge color="red" variant="light" w="fit-content">This order was cancelled</Badge> : <Stepper active={activeStep} size="xs" allowNextStepsSelect={false}>{steps.map((step) => <Stepper.Step key={step} label={step} />)}</Stepper>}
          <TrackOrderButton orderId={order._id} orderStatus={order.orderStatus} />
          {order.trackingNumber && <Text size="sm"><Text span fw={600}>Tracking number: </Text>{order.trackingNumber}</Text>}
          <Divider />
          <Text fw={600} size="sm">Delivery address</Text>
          <Text size="sm" c="dimmed">{order.shippingAddress?.fullName} · {order.shippingAddress?.phone}<br />{order.shippingAddress?.addressLine}, {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}</Text>
          <Divider />
          <Text fw={600} size="sm">Items</Text>
          {order.items?.map((item, index) => <Group key={`${item.product || item.productName}-${index}`} justify="space-between"><Text size="sm">{item.productName} × {item.quantity}</Text><Text size="sm">{formatPrice(Number(item.subtotal) || Number(item.price) * Number(item.quantity))}</Text></Group>)}
          <Group justify="space-between" pt="xs"><Text fw={700}>Total</Text><Text fw={700}>{formatPrice(Number(order.totalAmount) || 0)}</Text></Group>
        </Stack>;
      })()}
    </Modal>
    <Modal opened={Boolean(cancelCandidate)} onClose={() => setCancelCandidate(null)} title="Cancel this order?" centered>
      <Stack gap="md"><Text size="sm" c="dimmed">Order {cancelCandidate?.orderNumber} will be cancelled and its reserved stock returned.</Text><Group justify="flex-end"><Button variant="default" onClick={() => setCancelCandidate(null)}>Keep order</Button><Button color="red" onClick={confirmCancel} loading={isCancelling}>Cancel order</Button></Group></Stack>
    </Modal>
    <Modal opened={Boolean(reviewCandidate)} onClose={() => setReviewCandidate(null)} title={`Review ${reviewCandidate?.productName || "product"}`} centered>
      <form onSubmit={reviewForm.handleSubmit}><Stack gap="md">
        <Text size="sm" c="dimmed">Your review is marked as a verified purchase because this order was delivered.</Text>
        <Box><Text size="sm" fw={500} mb={6}>Your rating</Text><Rating value={reviewForm.values.rating} onChange={(rating) => reviewForm.setFieldValue("rating", rating)} /><Text size="xs" c="red" mt={4}>{reviewForm.errors.rating}</Text></Box>
        <TextInput label="Title" maxLength={100} placeholder="A short summary (optional)" {...reviewForm.getFieldProps("title")} />
        <Textarea label="Your review" required minRows={4} maxLength={1000} placeholder="What did you like or dislike?" {...reviewForm.getFieldProps("comment")} error={reviewForm.touched.comment && reviewForm.errors.comment} />
        <Group justify="flex-end"><Button type="button" variant="default" onClick={() => setReviewCandidate(null)}>Cancel</Button><Button type="submit" color="dark" loading={isSubmittingReview}>Submit review</Button></Group>
      </Stack></form>
    </Modal>
    </Stack>;
};
export default OrderHistory;
