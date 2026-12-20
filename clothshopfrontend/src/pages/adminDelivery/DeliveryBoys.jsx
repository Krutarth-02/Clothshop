import { useState } from "react";
import { Button, Group, Modal, Pagination, Paper, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { Plus, Search } from "lucide-react";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import AddDeliveryBoyModal from "../../components/adminDelivery/AddDeliveryBoyModal";
import DeliveryBoyTable from "../../components/adminDelivery/DeliveryBoyTable";
import { useDeleteDeliveryBoyMutation, useGetDeliveryBoysQuery, useUpdateDeliveryBoyMutation, useUpdateRiderAvailabilityMutation } from "../../features/adminDelivery/adminDeliveryApi";
import PageHead from "./PageHead";

export default function DeliveryBoys() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [debounced] = useDebouncedValue(search.trim(), 300);
  const [addOpen, add] = useDisclosure(false);
  const [toDelete, setToDelete] = useState(null);
  const { data, isLoading, isFetching, isError, refetch } = useGetDeliveryBoysQuery({ search: debounced || undefined, page, limit: 10 });
  const [setAvailability] = useUpdateRiderAvailabilityMutation();
  const [updateRider] = useUpdateDeliveryBoyMutation();
  const [deleteRider, { isLoading: deleting }] = useDeleteDeliveryBoyMutation();
  const run = async (promise, success) => { try { await promise.unwrap(); toast.success(success); } catch (error) { toast.error(error?.data?.message || "That action failed."); } };
  const totalPages = data?.pagination?.totalPages || 1;
  return <Stack gap="md">
    <PageHead title="Delivery boys" subtitle="Manage your riders, their vehicles and availability." actions={<Button leftSection={<Plus size={16} />} onClick={add.open}>Add delivery boy</Button>} />
    <Paper withBorder p="md" radius="lg" className="admin-panel"><Stack gap="md">
      <TextInput leftSection={<Search size={16} />} placeholder="Search by name, phone or employee ID" value={search} onChange={(event) => { setSearch(event.currentTarget.value); setPage(1); }} aria-label="Search riders" />
      {isLoading ? <LoadingState label="Loading riders" /> : isError ? <ErrorAlert title="Riders could not load" onRetry={refetch} /> :
        <div style={{ opacity: isFetching ? 0.6 : 1 }}><DeliveryBoyTable riders={data?.data || []}
          onAvailability={(rider, availability) => run(setAvailability({ id: rider._id, availability }), `Rider set ${availability}.`)}
          onToggleStatus={(rider) => run(updateRider({ id: rider._id, status: rider.status === "active" ? "inactive" : "active" }), "Rider status updated.")}
          onDelete={setToDelete} /></div>}
      {totalPages > 1 && <Group justify="flex-end"><Pagination total={totalPages} value={page} onChange={setPage} /></Group>}
    </Stack></Paper>
    <AddDeliveryBoyModal opened={addOpen} onClose={add.close} />
    <Modal opened={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Delete delivery boy?" centered radius="lg">
      <Text size="sm">{toDelete?.fullName || "This rider"} will be removed. Riders with active deliveries can't be deleted.</Text>
      <Group justify="flex-end" mt="md"><Button variant="default" onClick={() => setToDelete(null)}>Cancel</Button><Button color="red" loading={deleting} onClick={async () => { await run(deleteRider(toDelete._id), "Rider deleted."); setToDelete(null); }}>Delete</Button></Group>
    </Modal>
  </Stack>;
}
