import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Container, Group, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { Check, CircleAlert } from "lucide-react";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import OrderCelebration from "../../components/common/OrderCelebration";
import { formatPrice } from "../../components/product/productOptions";
import { useCreateStripeSessionMutation, useVerifyStripeSessionQuery } from "../../redux/auth/stripeApi";

// Where Stripe sends the customer back to. mode="success" confirms the payment; mode="cancelled" offers a retry.
export default function PaymentResult({ mode }) {
  const [params] = useSearchParams();
  return mode === "success" ? <Success sessionId={params.get("session_id")} /> : <Cancelled orderIds={(params.get("orderIds") || "").split(",").filter(Boolean)} />;
}

function Success({ sessionId }) {
  const { currentData, isLoading, isError, refetch } = useVerifyStripeSessionQuery(sessionId, { skip: !sessionId, pollingInterval: 3000 });
  if (!sessionId) return <Shell><ErrorAlert message="No payment session was found." /><Button component={Link} to="/shop" color="dark">Continue shopping</Button></Shell>;
  if (isLoading) return <LoadingState label="Confirming your payment" />;
  if (isError) return <Shell><ErrorAlert title="We couldn't confirm your payment" onRetry={refetch} /><Text size="sm" c="dimmed">If money was taken, your order will update automatically in a moment.</Text></Shell>;
  const { paid, orders = [] } = currentData?.data || {};
  return <Shell>
    {paid && <OrderCelebration />}
    <ThemeIcon size={58} radius="xl" color={paid ? "green" : "yellow"} variant="light">{paid ? <Check size={28} /> : <CircleAlert size={28} />}</ThemeIcon>
    <Title order={2} fw={500}>{paid ? "Payment successful" : "Waiting for payment confirmation"}</Title>
    {orders.map((order) => <Group key={order._id} justify="center"><Text size="sm" c="dimmed">Order {order.orderNumber}</Text><Text>{formatPrice(order.totalAmount)} {order.paymentStatus === "paid" ? "paid" : "pending"}</Text></Group>)}
    <Text size="sm" c="dimmed">{paid ? "A confirmation will be sent to your email. Your orders are available in your account." : "This page updates automatically."}</Text>
    <Button component={Link} to="/shop" color="dark">Continue shopping</Button>
  </Shell>;
}

function Cancelled({ orderIds }) {
  const navigate = useNavigate();
  const [createSession, { isLoading }] = useCreateStripeSessionMutation();
  const [error, setError] = useState("");
  const retry = async () => {
    setError("");
    try { const response = await createSession({ orderIds }).unwrap(); globalThis.location.assign(response.data.url); }
    catch (failure) { setError(failure?.data?.message || "We couldn't restart the payment. Please try again."); }
  };
  return <Shell>
    <ThemeIcon size={58} radius="xl" color="yellow" variant="light"><CircleAlert size={28} /></ThemeIcon>
    <Title order={2} fw={500}>Payment not completed</Title>
    <Text size="sm" c="dimmed">Your order is saved but still unpaid. You can try the payment again whenever you're ready.</Text>
    <ErrorAlert message={error} />
    <Group><Button variant="default" onClick={() => navigate("/profile")}>View my orders</Button><Button color="dark" loading={isLoading} disabled={!orderIds.length} onClick={retry}>Retry payment</Button></Group>
  </Shell>;
}

function Shell({ children }) {
  return <Container size="sm" py={{ base: 32, md: 64 }}><Paper withBorder radius="md" p={{ base: 24, md: 48 }}><Stack align="center" ta="center" gap="md" role="status">{children}</Stack></Paper></Container>;
}
