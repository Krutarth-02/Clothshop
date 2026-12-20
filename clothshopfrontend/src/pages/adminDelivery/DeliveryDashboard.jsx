import { Paper, Stack, Text } from "@mantine/core";
import { Bike, CheckCircle2, Clock, Truck } from "lucide-react";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import DeliveryStats from "../../components/adminDelivery/DeliveryStats";
import DeliveryTable from "../../components/adminDelivery/DeliveryTable";
import { useGetAdminDeliveriesQuery, useGetDeliveryBoysQuery } from "../../features/adminDelivery/adminDeliveryApi";
import PageHead from "./PageHead";

const inProgress = ["assigned", "accepted", "pickup_started", "picked_up", "in_transit", "out_for_delivery"];

export default function DeliveryDashboard() {
  const deliveries = useGetAdminDeliveriesQuery({ limit: 100 });
  const riders = useGetDeliveryBoysQuery({ limit: 100 });
  if (deliveries.isLoading || riders.isLoading) return <LoadingState label="Loading deliveries" />;
  if (deliveries.isError || riders.isError) return <ErrorAlert title="Delivery data could not load" onRetry={() => { deliveries.refetch(); riders.refetch(); }} />;
  const list = deliveries.data?.data || [];
  const riderList = riders.data?.data || [];
  const count = (statuses) => list.filter((item) => statuses.includes(item.status)).length;
  const stats = [
    { label: "Total deliveries", value: deliveries.data?.pagination?.total ?? list.length, note: "All time", tone: "blue", icon: Truck },
    { label: "In progress", value: count(inProgress), note: "Assigned and moving", tone: "peach", icon: Clock },
    { label: "Delivered", value: count(["delivered"]), note: "Completed", tone: "sage", icon: CheckCircle2 },
    { label: "Riders online", value: riderList.filter((rider) => rider.availability === "online").length, note: `${riderList.length} riders total`, tone: "rose", icon: Bike },
  ];
  return <Stack gap="lg"><PageHead title="Delivery overview" subtitle="Live view of riders and deliveries in your workspace." />
    <DeliveryStats stats={stats} />
    <Paper withBorder p="md" radius="lg" className="admin-panel"><Text fw={600} mb="sm">Recent deliveries</Text><DeliveryTable deliveries={list.slice(0, 8)} /></Paper>
  </Stack>;
}
