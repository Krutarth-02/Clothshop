import { createElement } from "react";
import { Button, Center, Loader, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { CheckCircle2, Clock, PackageCheck, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGetDashboardQuery, useGetMyDeliveriesQuery } from "../../features/deliveryBoy/deliveryBoyApi";
import DeliveryCard from "../../components/deliveryBoy/DeliveryCard";

const StatCard = ({ label, value, note, tone, icon }) => (
  <Paper className={`admin-stat-card tone-${tone}`} withBorder>
    <span className="admin-stat-icon">{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>
    <div className="admin-stat-copy">
      <div className="admin-stat-label">{label}</div>
      <div className="admin-stat-figure">{value ?? 0}</div>
      <div className="admin-stat-sub">{note}</div>
    </div>
  </Paper>
);

const DeliveryBoyDashboard = () => {
  const navigate = useNavigate();
  const { data, isLoading } = useGetDashboardQuery();
  const { data: deliveryData } = useGetMyDeliveriesQuery({ status: "assigned", limit: 5 });
  const stats = data?.stats || data?.data?.stats || {};
  const deliveries = deliveryData?.deliveries || deliveryData?.data?.deliveries || [];

  if (isLoading) return <Center py="xl"><Loader /></Center>;

  return (
    <>
      <div className="admin-heading-row">
        <div>
          <Text className="admin-eyebrow">DELIVERY PARTNER</Text>
          <Title order={1} className="admin-heading">Dashboard</Title>
          <Text c="dimmed" size="sm">Welcome to your delivery workspace.</Text>
        </div>
      </div>

      <SimpleGrid cols={{ base: 1, xs: 2, xl: 4 }} spacing="md" className="admin-stat-grid">
        <StatCard label="Assigned deliveries" value={stats.assigned} note="Waiting for you" tone="peach" icon={PackageCheck} />
        <StatCard label="Completed" value={stats.completed} note="Delivered orders" tone="sage" icon={CheckCircle2} />
        <StatCard label="Pending" value={stats.pending} note="Still in progress" tone="blue" icon={Clock} />
        <StatCard label="Today's earnings" value={`₹${stats.todayEarnings || 0}`} note="Earned today" tone="rose" icon={Wallet} />
      </SimpleGrid>

      <Paper className="admin-panel" withBorder mt="md">
        <div className="admin-panel-heading"><div><h2>Recent assigned deliveries</h2><Text size="xs" c="dimmed">Your latest assignments</Text></div></div>
        <Stack gap="md" mt="sm">
          {deliveries.length === 0
            ? <Text c="dimmed" size="sm">No assigned deliveries currently.</Text>
            : deliveries.map((delivery) => <DeliveryCard key={delivery._id} delivery={delivery} />)}
          <Button variant="light" color="violet" onClick={() => navigate("/delivery-boy/deliveries")}>View all deliveries</Button>
        </Stack>
      </Paper>
    </>
  );
};

export default DeliveryBoyDashboard;

