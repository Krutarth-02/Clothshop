import { Link, useParams } from "react-router-dom";
import { Anchor, Avatar, Badge, Box, Button, Container, Group, Paper, Stack, Text, Timeline, Title } from "@mantine/core";
import { ArrowLeft, Check, Phone, Truck } from "lucide-react";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import LiveDeliveryMap from "./LiveDeliveryMap";
import { useGetDeliveryTrackingQuery } from "./trackingApi";
import { useLiveTracking } from "./useLiveTracking";

const labels = { pending: "Preparing your delivery", searching: "Finding a rider", assigned: "Rider assigned", accepted: "Rider accepted", pickup_started: "Heading to pickup", picked_up: "Order picked up", in_transit: "On the way", out_for_delivery: "Out for delivery", delivered: "Delivered", failed: "Delivery failed", cancelled: "Cancelled" };
const finished = ["delivered", "cancelled", "failed", "returned"];
const label = (status) => labels[status] || String(status || "").replaceAll("_", " ");

export default function CustomerDeliveryTracking() {
  const { deliveryId } = useParams();
  const { currentData, isLoading, isError, refetch } = useGetDeliveryTrackingQuery(deliveryId, { pollingInterval: 20000 });
  const tracking = currentData?.tracking;
  const live = !finished.includes(tracking?.status);
  const { location, connected } = useLiveTracking(deliveryId, Boolean(tracking) && live);

  if (isLoading) return <LoadingState label="Loading delivery tracking" />;
  if (isError || !tracking) return <Container size="sm" py="xl"><ErrorAlert title="We couldn't load this delivery" message="It may not exist, or it isn't yours to view." onRetry={refetch} /></Container>;
  const rider = tracking.rider;
  const position = live ? location || tracking.currentLocation : null;
  const history = [...(tracking.statusHistory || [])].reverse();

  return <Container size="md" py={{ base: "md", md: "xl" }}><Stack gap="lg">
    <Anchor component={Link} to="/profile" size="sm"><Group gap={6}><ArrowLeft size={14} />Back to my orders</Group></Anchor>
    <Group justify="space-between" align="flex-start">
      <Box><Title order={2} fw={500}>Track your order</Title><Text c="dimmed" size="sm">{tracking.orderNumber ? `Order ${tracking.orderNumber}` : `Delivery ${deliveryId}`}</Text></Box>
      {live && <Badge color={connected ? "green" : "yellow"} variant="light">{connected ? "Live" : "Connecting…"}</Badge>}
    </Group>

    <Paper withBorder radius="md" p="lg"><Group justify="space-between"><Box>
      <Text c="dimmed" size="sm">Status</Text><Title order={3} fw={500}>{label(tracking.status)}</Title>
      <Text c="dimmed" size="sm" mt={6}>{tracking.estimatedDeliveryAt && live ? `Estimated arrival: ${new Date(tracking.estimatedDeliveryAt).toLocaleString()}` : live ? "Arrival estimate isn't available yet." : ""}</Text>
    </Box><Truck size={34} strokeWidth={1.5} /></Group></Paper>

    {live && <Paper withBorder radius="md" p="md"><Title order={4} fw={500} mb="sm">Live location</Title><LiveDeliveryMap location={position} /></Paper>}

    {rider && <Paper withBorder radius="md" p="md"><Group justify="space-between"><Group>
      <Avatar src={rider.profilePicture} size="lg" radius="xl" name={rider.name} color="indigo" />
      <Box><Text fw={600}>{rider.name}</Text><Text c="dimmed" size="sm">Your delivery partner</Text></Box></Group>
      {rider.phone && live && <Button component="a" href={`tel:${rider.phone}`} leftSection={<Phone size={16} />} variant="light">Call rider</Button>}</Group></Paper>}

    <Paper withBorder radius="md" p="md"><Title order={4} fw={500} mb="md">Delivery timeline</Title>
      {history.length === 0 ? <Text c="dimmed" size="sm">No updates yet.</Text> :
        <Timeline active={0} bulletSize={24} lineWidth={2}>{history.map((item, index) => <Timeline.Item key={item._id || index} bullet={<Check size={13} />} title={label(item.status)}>
          <Text c="dimmed" size="xs">{item.timestamp ? new Date(item.timestamp).toLocaleString() : ""}</Text>{item.note && <Text size="sm">{item.note}</Text>}</Timeline.Item>)}</Timeline>}
    </Paper>
  </Stack></Container>;
}
