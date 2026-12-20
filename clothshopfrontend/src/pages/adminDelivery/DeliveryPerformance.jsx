import { Badge, Paper, Progress, Stack, Table, Text } from "@mantine/core";
import { CheckCircle2, Star, XCircle } from "lucide-react";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import DeliveryStats from "../../components/adminDelivery/DeliveryStats";
import { useGetDeliveryBoysQuery } from "../../features/adminDelivery/adminDeliveryApi";
import PageHead from "./PageHead";

export default function DeliveryPerformance() {
  const { data, isLoading, isError, refetch } = useGetDeliveryBoysQuery({ limit: 100 });
  if (isLoading) return <LoadingState label="Loading performance" />;
  if (isError) return <ErrorAlert title="Performance data could not load" onRetry={refetch} />;
  const riders = (data?.data || []).map((rider) => {
    const assigned = rider.totalAssignedDeliveries || 0, done = rider.totalCompletedDeliveries || 0;
    return { ...rider, assigned, done, failed: rider.totalFailedDeliveries || 0, rate: assigned ? Math.round((done / assigned) * 100) : 0 };
  }).sort((a, b) => b.done - a.done);
  const total = (key) => riders.reduce((sum, rider) => sum + rider[key], 0);
  const rated = riders.filter((rider) => rider.totalRatings > 0);
  const avgRating = rated.length ? (rated.reduce((sum, rider) => sum + rider.rating, 0) / rated.length).toFixed(1) : "—";
  return <Stack gap="lg"><PageHead title="Rider performance" subtitle="Completion rates and ratings across your riders." />
    <DeliveryStats stats={[
      { label: "Completed", value: total("done"), note: "All riders", tone: "sage", icon: CheckCircle2 },
      { label: "Failed", value: total("failed"), note: "All riders", tone: "rose", icon: XCircle },
      { label: "Average rating", value: avgRating, note: `${rated.length} rated riders`, tone: "peach", icon: Star },
    ]} />
    <Paper withBorder p="md" radius="lg" className="admin-panel">
      {riders.length === 0 ? <Text c="dimmed" size="sm">No riders yet.</Text> : <Table.ScrollContainer minWidth={640}><Table verticalSpacing="sm">
        <Table.Thead><Table.Tr><Table.Th>Rider</Table.Th><Table.Th>Delivered</Table.Th><Table.Th>Failed</Table.Th><Table.Th>Success rate</Table.Th><Table.Th>Rating</Table.Th></Table.Tr></Table.Thead>
        <Table.Tbody>{riders.map((rider) => <Table.Tr key={rider._id}>
          <Table.Td><Text size="sm" fw={600}>{rider.fullName || "Rider"}</Text></Table.Td><Table.Td>{rider.done}</Table.Td><Table.Td>{rider.failed}</Table.Td>
          <Table.Td miw={160}><Progress value={rider.rate} color={rider.rate >= 80 ? "green" : rider.rate >= 50 ? "yellow" : "red"} /><Text size="xs" c="dimmed" mt={4}>{rider.assigned ? `${rider.rate}%` : "No deliveries yet"}</Text></Table.Td>
          <Table.Td>{rider.totalRatings ? <Badge variant="light" color="yellow">{Number(rider.rating).toFixed(1)} ★ ({rider.totalRatings})</Badge> : <Text size="xs" c="dimmed">Not rated</Text>}</Table.Td>
        </Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>}
    </Paper></Stack>;
}
