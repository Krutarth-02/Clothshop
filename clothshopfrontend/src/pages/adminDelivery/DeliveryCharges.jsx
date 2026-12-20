import { Paper, Stack, Table, Text } from "@mantine/core";
import { Banknote, Percent, Receipt } from "lucide-react";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import DeliveryStats from "../../components/adminDelivery/DeliveryStats";
import { label } from "../../components/adminDelivery/deliveryHelpers";
import { formatPrice } from "../../components/product/productOptions";
import { useGetAdminDeliveriesQuery } from "../../features/adminDelivery/adminDeliveryApi";
import PageHead from "./PageHead";

const sumOf = (list, key) => list.reduce((sum, item) => sum + (Number(item.charges?.[key]) || 0), 0);

export default function DeliveryCharges() {
  const { data, isLoading, isError, refetch } = useGetAdminDeliveriesQuery({ limit: 100 });
  if (isLoading) return <LoadingState label="Loading delivery charges" />;
  if (isError) return <ErrorAlert title="Delivery charges could not load" onRetry={refetch} />;
  const list = data?.data || [];
  const byMode = Object.entries(list.reduce((acc, item) => { const mode = item.deliveryMode || "own"; acc[mode] ||= { count: 0, total: 0 }; acc[mode].count += 1; acc[mode].total += Number(item.charges?.total ?? item.charges?.deliveryFee) || 0; return acc; }, {}));
  return <Stack gap="lg"><PageHead title="Delivery charges" subtitle={`Charges across your latest ${list.length} deliveries.`} />
    <DeliveryStats stats={[
      { label: "Delivery fees", value: formatPrice(sumOf(list, "deliveryFee")), note: "Charged to customers", tone: "blue", icon: Banknote },
      { label: "Platform + provider fees", value: formatPrice(sumOf(list, "platformFee") + sumOf(list, "providerFee")), note: "Your delivery costs", tone: "peach", icon: Receipt },
      { label: "Tax", value: formatPrice(sumOf(list, "tax")), note: "On delivery charges", tone: "rose", icon: Percent },
    ]} />
    <Paper withBorder p="md" radius="lg" className="admin-panel">
      {byMode.length === 0 ? <Text c="dimmed" size="sm">No deliveries yet.</Text> : <Table verticalSpacing="sm"><Table.Thead><Table.Tr><Table.Th>Delivery mode</Table.Th><Table.Th>Deliveries</Table.Th><Table.Th>Total charges</Table.Th></Table.Tr></Table.Thead>
        <Table.Tbody>{byMode.map(([mode, row]) => <Table.Tr key={mode}><Table.Td tt="capitalize">{label(mode)}</Table.Td><Table.Td>{row.count}</Table.Td><Table.Td>{formatPrice(row.total)}</Table.Td></Table.Tr>)}</Table.Tbody></Table>}
    </Paper></Stack>;
}
