import { Badge, Button, Table, Text } from "@mantine/core";
import { formatPrice } from "../product/productOptions";
import { deliveryTotal, label, statusColor, unassignedStatuses } from "./deliveryHelpers";

export default function DeliveryTable({ deliveries = [], onAssign }) {
  if (!deliveries.length) return <div className="admin-empty"><Text fw={600}>No deliveries found</Text><Text size="sm" c="dimmed">Deliveries appear here once orders are ready to ship.</Text></div>;
  return <Table.ScrollContainer minWidth={820}><Table verticalSpacing="sm" highlightOnHover>
    <Table.Thead><Table.Tr><Table.Th>Delivery</Table.Th><Table.Th>Order</Table.Th><Table.Th>City</Table.Th><Table.Th>Rider</Table.Th><Table.Th>Status</Table.Th><Table.Th>Charge</Table.Th><Table.Th aria-label="Actions" /></Table.Tr></Table.Thead>
    <Table.Tbody>{deliveries.map((delivery) => <Table.Tr key={delivery._id}>
      <Table.Td><Text size="sm" fw={600}>{delivery.deliveryNumber || delivery._id.slice(-6)}</Text><Text size="xs" c="dimmed" tt="capitalize">{label(delivery.deliveryMode)}</Text></Table.Td>
      <Table.Td><Text size="sm">{delivery.orderId?.orderNumber || "—"}</Text></Table.Td>
      <Table.Td><Text size="sm">{delivery.deliveryAddress?.city || delivery.orderId?.shippingAddress?.city || "—"}</Text></Table.Td>
      <Table.Td><Text size="sm">{delivery.assignedTo?.fullName || "Unassigned"}</Text></Table.Td>
      <Table.Td><Badge variant="light" color={statusColor(delivery.status)}>{label(delivery.status)}</Badge></Table.Td>
      <Table.Td><Text size="sm">{formatPrice(deliveryTotal(delivery))}</Text></Table.Td>
      <Table.Td>{onAssign && unassignedStatuses.includes(delivery.status) && <Button size="xs" variant="light" onClick={() => onAssign(delivery)}>Assign</Button>}</Table.Td>
    </Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>;
}
