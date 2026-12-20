import { useState } from "react";
import { Button, Group, Modal, Select, Stack, Text } from "@mantine/core";
import toast from "react-hot-toast";
import { useAssignDeliveryMutation, useGetDeliveryBoysQuery } from "../../features/adminDelivery/adminDeliveryApi";

export default function AssignDeliveryModal({ delivery, onClose }) {
  const [riderId, setRiderId] = useState(null);
  const { data, isLoading } = useGetDeliveryBoysQuery({ status: "active", limit: 100 }, { skip: !delivery });
  const [assign, { isLoading: assigning }] = useAssignDeliveryMutation();
  const riders = (data?.data || []).map((rider) => ({ value: rider._id, label: `${rider.fullName || rider.userId?.fullName || "Rider"} (${rider.availability || "offline"})` }));
  const submit = async () => {
    try { await assign({ deliveryId: delivery._id, deliveryBoyId: riderId }).unwrap(); toast.success("Delivery assigned."); setRiderId(null); onClose(); }
    catch (error) { toast.error(error?.data?.message || "Could not assign this delivery."); }
  };
  return <Modal opened={Boolean(delivery)} onClose={onClose} title="Assign delivery" centered radius="lg">
    <Stack gap="sm"><Text size="sm" c="dimmed">Delivery {delivery?.deliveryNumber || ""} · {delivery?.deliveryAddress?.city || ""}</Text>
      <Select label="Delivery boy" placeholder={isLoading ? "Loading riders…" : "Choose a rider"} data={riders} value={riderId} onChange={setRiderId} searchable nothingFoundMessage="No active riders" />
      <Group justify="flex-end"><Button variant="default" onClick={onClose}>Cancel</Button><Button disabled={!riderId} loading={assigning} onClick={submit}>Assign</Button></Group></Stack>
  </Modal>;
}
