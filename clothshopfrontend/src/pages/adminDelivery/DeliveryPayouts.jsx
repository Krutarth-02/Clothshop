import { Paper, Stack, Table, Text } from "@mantine/core";
import { Banknote, Bike } from "lucide-react";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import DeliveryStats from "../../components/adminDelivery/DeliveryStats";
import { deliveryTotal } from "../../components/adminDelivery/deliveryHelpers";
import { formatPrice } from "../../components/product/productOptions";
import { useGetAdminDeliveriesQuery } from "../../features/adminDelivery/adminDeliveryApi";
import PageHead from "./PageHead";

// Estimated from delivered deliveries: the backend has no payout ledger yet.
export default function DeliveryPayouts() {
  const { data, isLoading, isError, refetch } = useGetAdminDeliveriesQuery({ status: "delivered", limit: 100 });
  if (isLoading) return <LoadingState label="Loading payouts" />;
  if (isError) return <ErrorAlert title="Payouts could not load" onRetry={refetch} />;
  const rows = Object.values((data?.data || []).filter((item) => item.assignedTo).reduce((acc, item) => {
    const id = item.assignedTo._id; acc[id] ||= { id, name: item.assignedTo.fullName || "Rider", count: 0, amount: 0 };
    acc[id].count += 1; acc[id].amount += deliveryTotal(item); return acc;
  }, {})).sort((a, b) => b.amount - a.amount);
  return <Stack gap="lg"><PageHead title="Rider payouts" subtitle="Estimated earnings from delivered orders (latest 100). Payment tracking isn't built yet." />
    <DeliveryStats stats={[
      { label: "Estimated payouts", value: formatPrice(rows.reduce((sum, row) => sum + row.amount, 0)), note: "Delivered, not yet tracked as paid", tone: "sage", icon: Banknote },
      { label: "Riders earning", value: rows.length, note: "With delivered orders", tone: "blue", icon: Bike },
    ]} />
    <Paper withBorder p="md" radius="lg" className="admin-panel">
      {rows.length === 0 ? <Text c="dimmed" size="sm">No completed deliveries yet.</Text> : <Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Rider</Table.Th><Table.Th>Deliveries</Table.Th><Table.Th>Estimated earnings</Table.Th></Table.Tr></Table.Thead>
        <Table.Tbody>{rows.map((row) => <Table.Tr key={row.id}><Table.Td>{row.name}</Table.Td><Table.Td>{row.count}</Table.Td><Table.Td>{formatPrice(row.amount)}</Table.Td></Table.Tr>)}</Table.Tbody></Table>}
    </Paper></Stack>;
}
