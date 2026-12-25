import { useState } from "react";
import { Button, Progress, Stack, Text } from "@mantine/core";
import { AlertTriangle, Bike, CheckCircle2, Clock, MapPin, PackageCheck, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import AssignDeliveryModal from "../../../components/adminDelivery/AssignDeliveryModal";
import { dateTimeText, deliveryColors, money, titleCase, useWorkspaceData } from "./helpers";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, StatGrid, StatusBadge } from "./ui";

const orderNo = (d) => d.orderId?.orderNumber || d.deliveryNumber || "—";
const place = (d) => [d.deliveryAddress?.name, d.deliveryAddress?.city].filter(Boolean).join(", ") || "—";
const baseColumns = [
  { key: "order", label: "Order", value: orderNo, sortable: true, render: (d) => <Text size="sm" fw={600}>{orderNo(d)}</Text> },
  { key: "to", label: "Deliver to", value: place },
  { key: "rider", label: "Rider", value: (d) => d.assignedTo?.fullName || "Not assigned" },
  { key: "status", label: "Status", value: (d) => d.status, sortable: true, render: (d) => <StatusBadge value={d.status} colors={deliveryColors} /> },
  { key: "created", label: "Created", value: (d) => d.createdAt, sortable: true, render: (d) => dateTimeText(d.createdAt) },
];

function DeliveryList({ workspace, title, subtitle, statuses, icon, tone, note, exportName, extra = [], emptyDetail, toolbarLink }) {
  const data = useWorkspaceData(workspace, ["deliveries"]);
  const rows = data.deliveries.filter((d) => statuses.includes(d.status));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Delivery Management" title={title} subtitle={subtitle} actions={toolbarLink} />
    <StatGrid stats={[{ label: title, value: rows.length, note, tone, icon }, { label: "All deliveries", value: data.deliveries.length, note: "Latest 100", tone: "blue", icon: Truck }]} />
    <DataTable exportName={exportName} searchPlaceholder="Search deliveries" rows={rows} columns={[...baseColumns, ...extra]} empty={<Empty title="Nothing here right now" detail={emptyDetail} />} />
  </ModuleBoundary>;
}

export function DeliveryRequests({ workspace }) {
  const [assigning, setAssigning] = useState(null);
  const assign = { key: "assign", label: "", value: () => "", render: (d) => <Button size="xs" variant="light" onClick={() => setAssigning(d)}>Assign rider</Button> };
  return <>
    <DeliveryList workspace={workspace} title="Delivery Requests" subtitle="New deliveries that still need a rider." statuses={["pending", "searching"]} icon={Clock} tone="peach" note="Waiting for a rider" exportName="delivery-requests" extra={[assign]} emptyDetail="Every delivery has a rider." />
    <AssignDeliveryModal delivery={assigning} onClose={() => setAssigning(null)} />
  </>;
}
export const PickupManagement = ({ workspace }) => <DeliveryList workspace={workspace} title="Pickup Management" subtitle="Deliveries assigned to a rider and waiting to be collected." statuses={["assigned", "accepted", "pickup_started"]} icon={PackageCheck} tone="blue" note="Awaiting pickup" exportName="pickups" emptyDetail="No pickups are pending." />;
export const ShipmentTracking = ({ workspace }) => <DeliveryList workspace={workspace} title="Shipment Tracking" subtitle="Deliveries on the road. Open a live tracking page for any of them." statuses={["picked_up", "in_transit", "out_for_delivery"]} icon={MapPin} tone="sage" note="On the way" exportName="shipments" emptyDetail="Nothing is on the road at the moment." extra={[{ key: "track", label: "", value: () => "", render: (d) => <Button component={Link} to={`/track-delivery/${d._id}`} target="_blank" size="xs" variant="light">Live tracking</Button> }]} />;
export const FailedDeliveries = ({ workspace }) => <DeliveryList workspace={workspace} title="Failed Deliveries" subtitle="Deliveries a rider could not complete, with the reason given." statuses={["failed"]} icon={AlertTriangle} tone="rose" note="Need follow-up" exportName="failed-deliveries" emptyDetail="No failed deliveries. Nice work." extra={[{ key: "reason", label: "Reason", value: (d) => [d.failure?.reason, d.failure?.description].filter(Boolean).join(" — ") || "No reason recorded" }]} />;

export function DeliveryReports({ workspace }) {
  const data = useWorkspaceData(workspace, ["deliveries", "riders"]);
  const list = data.deliveries;
  const done = list.filter((d) => d.status === "delivered").length;
  const failed = list.filter((d) => d.status === "failed").length;
  const statuses = [...new Set(list.map((d) => d.status))].map((status) => ({ _id: status, status, count: list.filter((d) => d.status === status).length }));
  const riderRows = data.riders.map((rider) => { const mine = list.filter((d) => String(d.assignedTo?._id || d.assignedTo) === String(rider._id)); return { _id: rider._id, name: rider.fullName, total: mine.length, delivered: mine.filter((d) => d.status === "delivered").length, failed: mine.filter((d) => d.status === "failed").length, active: mine.filter((d) => !["delivered", "failed", "cancelled"].includes(d.status)).length }; });
  const charges = list.reduce((sum, d) => sum + (Number(d.charges?.total) || 0), 0);
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Analytics & Reports" title="Delivery Reports" subtitle="Success rate, workload and delivery charges." />
    <StatGrid stats={[{ label: "Deliveries", value: list.length, note: "Latest 100", tone: "blue", icon: Truck }, { label: "Success rate", value: `${done + failed ? Math.round((done / (done + failed)) * 100) : 0}%`, note: `${done} delivered · ${failed} failed`, tone: "sage", icon: CheckCircle2 }, { label: "Delivery charges", value: money(charges), tone: "peach", icon: Truck }, { label: "Riders", value: data.riders.length, note: `${data.riders.filter((r) => r.availability === "online").length} online`, tone: "rose", icon: Bike }]} />
    <Panel title="By status"><Stack gap="xs">{statuses.length ? statuses.map((row) => <div key={row.status}><Text size="sm" mb={2}>{titleCase(row.status)} · {row.count}</Text><Progress value={(row.count / list.length) * 100} color={deliveryColors[row.status]} size="sm" /></div>) : <Empty title="No deliveries yet" />}</Stack></Panel>
    <Panel title="By rider"><DataTable exportName="delivery-by-rider" searchPlaceholder="Search riders" minWidth={520} rows={riderRows} columns={[{ key: "name", label: "Rider", value: (r) => r.name, sortable: true }, { key: "total", label: "Assigned", value: (r) => r.total, sortable: true }, { key: "delivered", label: "Delivered", value: (r) => r.delivered, sortable: true }, { key: "failed", label: "Failed", value: (r) => r.failed, sortable: true }, { key: "active", label: "In progress", value: (r) => r.active, sortable: true }]} /></Panel>
  </ModuleBoundary>;
}
