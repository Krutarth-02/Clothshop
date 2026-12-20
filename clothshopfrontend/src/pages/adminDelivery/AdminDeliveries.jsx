import { useState } from "react";
import { Group, Pagination, Paper, Select, Stack } from "@mantine/core";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import AssignDeliveryModal from "../../components/adminDelivery/AssignDeliveryModal";
import DeliveryTable from "../../components/adminDelivery/DeliveryTable";
import { useGetAdminDeliveriesQuery } from "../../features/adminDelivery/adminDeliveryApi";
import PageHead from "./PageHead";

const statuses = ["pending", "searching", "assigned", "accepted", "picked_up", "in_transit", "out_for_delivery", "delivered", "failed", "cancelled"].map((value) => ({ value, label: value.replaceAll("_", " ") }));

export default function AdminDeliveries() {
  const [status, setStatus] = useState(null);
  const [page, setPage] = useState(1);
  const [assigning, setAssigning] = useState(null);
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminDeliveriesQuery({ status: status || undefined, page, limit: 10 });
  const totalPages = data?.pagination?.totalPages || 1;
  return <Stack gap="md">
    <PageHead title="Deliveries" subtitle="Track every delivery and assign riders to new ones." actions={<Select placeholder="All statuses" data={statuses} value={status} onChange={(value) => { setStatus(value); setPage(1); }} clearable aria-label="Filter by status" />} />
    <Paper withBorder p="md" radius="lg" className="admin-panel"><Stack gap="md">
      {isLoading ? <LoadingState label="Loading deliveries" /> : isError ? <ErrorAlert title="Deliveries could not load" onRetry={refetch} /> : <div style={{ opacity: isFetching ? 0.6 : 1 }}><DeliveryTable deliveries={data?.data || []} onAssign={setAssigning} /></div>}
      {totalPages > 1 && <Group justify="flex-end"><Pagination total={totalPages} value={page} onChange={setPage} /></Group>}
    </Stack></Paper>
    <AssignDeliveryModal delivery={assigning} onClose={() => setAssigning(null)} />
  </Stack>;
}
