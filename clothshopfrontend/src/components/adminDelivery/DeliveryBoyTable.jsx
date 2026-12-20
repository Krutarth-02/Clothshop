import { ActionIcon, Badge, Group, Menu, Table, Text } from "@mantine/core";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { availabilityColor, label } from "./deliveryHelpers";

export default function DeliveryBoyTable({ riders = [], onAvailability, onDelete, onToggleStatus }) {
  if (!riders.length) return <div className="admin-empty"><Text fw={600}>No delivery boys yet</Text><Text size="sm" c="dimmed">Add a rider to start assigning deliveries.</Text></div>;
  return <Table.ScrollContainer minWidth={760}><Table verticalSpacing="sm" highlightOnHover>
    <Table.Thead><Table.Tr><Table.Th>Rider</Table.Th><Table.Th>Vehicle</Table.Th><Table.Th>Availability</Table.Th><Table.Th>Status</Table.Th><Table.Th>Delivered</Table.Th><Table.Th aria-label="Actions" /></Table.Tr></Table.Thead>
    <Table.Tbody>{riders.map((rider) => <Table.Tr key={rider._id}>
      <Table.Td><Text size="sm" fw={600}>{rider.fullName || rider.userId?.fullName || "Rider"}</Text><Text size="xs" c="dimmed">{rider.phone || rider.userId?.email || ""}{rider.employeeId ? ` · ${rider.employeeId}` : ""}</Text></Table.Td>
      <Table.Td><Text size="sm" tt="capitalize">{label(rider.vehicle?.type)}</Text><Text size="xs" c="dimmed">{rider.vehicle?.number || ""}</Text></Table.Td>
      <Table.Td><Badge variant="light" color={availabilityColor(rider.availability)}>{rider.availability || "offline"}</Badge></Table.Td>
      <Table.Td><Badge variant="light" color={rider.status === "active" ? "green" : "gray"}>{rider.status || "—"}</Badge></Table.Td>
      <Table.Td><Text size="sm">{rider.totalCompletedDeliveries ?? 0} / {rider.totalAssignedDeliveries ?? 0}</Text></Table.Td>
      <Table.Td><Menu position="bottom-end" withinPortal><Menu.Target><ActionIcon variant="subtle" color="gray" aria-label="Rider actions"><MoreHorizontal size={18} /></ActionIcon></Menu.Target>
        <Menu.Dropdown>
          {["online", "offline"].filter((value) => value !== rider.availability).map((value) => <Menu.Item key={value} onClick={() => onAvailability(rider, value)}>Set {value}</Menu.Item>)}
          <Menu.Item onClick={() => onToggleStatus(rider)}>{rider.status === "active" ? "Deactivate" : "Activate"}</Menu.Item>
          <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={() => onDelete(rider)}>Delete</Menu.Item>
        </Menu.Dropdown></Menu></Table.Td>
    </Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>;
}
