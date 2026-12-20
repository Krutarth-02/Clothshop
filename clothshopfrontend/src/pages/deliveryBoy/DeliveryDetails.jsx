import { useDeliveryGPS } from "../../features/deliveryBoy/useDeliveryGPS";
import {
  Stack,
  Card,
  Title,
  Text,
  Button,
  Group,
  Divider,
  Loader,
  Center,
  Textarea,
  TextInput,
} from "@mantine/core";

import { useState } from "react";

import { useParams } from "react-router-dom";

import { notifications } from "@mantine/notifications";

import {
  useGetDeliveryDetailsQuery,
  useUpdateDeliveryStatusMutation,
} from "../../features/deliveryBoy/deliveryBoyApi";

import DeliveryStatusBadge from "../../components/deliveryBoy/DeliveryStatusBadge";

const DeliveryDetails = () => {
  const { id } = useParams();

  const [note, setNote] = useState("");
  const [otp, setOtp] = useState("");

  const { data, isLoading } = useGetDeliveryDetailsQuery(id);

  const [updateStatus, { isLoading: updating }] =
    useUpdateDeliveryStatusMutation();

  const delivery = data?.delivery;

  const nextStatus = {
    assigned: "accepted",
    accepted: "pickup_started",
    pickup_started: "picked_up",
    picked_up: "in_transit",
    in_transit: "out_for_delivery",
    out_for_delivery: "delivered",
  };

  const status = delivery?.status;
  useDeliveryGPS(id, ["accepted", "pickup_started", "picked_up", "in_transit", "out_for_delivery"].includes(status));

  const handleUpdate = async () => {
    const newStatus = nextStatus[status];

    if (!newStatus) return;

    try {
      await updateStatus({
        id,
        status: newStatus,
        note,
        otp,
      }).unwrap();

      setNote("");
      setOtp("");

      notifications.show({
        title: "Success",
        message: `Delivery updated to ${newStatus.replaceAll("_", " ")}`,
        color: "green",
      });
    } catch (error) {
      notifications.show({
        title: "Update failed",
        message: error?.data?.message || "Unable to update delivery",
        color: "red",
      });
    }
  };

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  if (!delivery) {
    return <Text>Delivery not found.</Text>;
  }

  const customer = delivery.customer || {};

  const address =
    delivery.deliveryAddress?.addressLine1 ||
    "Address unavailable";

  return (
    <Stack gap="lg">
      <Title order={2}>Delivery Details</Title>

      <Card withBorder padding="lg">
        <Group justify="space-between">
          <Title order={4}>
            Order #{delivery.orderNumber || delivery.orderId}
          </Title>

          <DeliveryStatusBadge status={status} />
        </Group>

        <Divider my="md" />

        <Stack gap="xs">
          <Text fw={600}>Customer Information</Text>

          <Text>
            Name: {customer.fullName || delivery.customerName || "N/A"}
          </Text>

          <Text>
            Phone: {customer.contactNumber || delivery.customerPhone || "N/A"}
          </Text>
        </Stack>

        <Divider my="md" />

        <Stack gap="xs">
          <Text fw={600}>Delivery Address</Text>

          <Text>{address}</Text>

          {delivery.deliveryAddress?.city && (
            <Text c="dimmed" size="sm">
              {delivery.deliveryAddress.city}
            </Text>
          )}
        </Stack>

        <Divider my="md" />

        <Group justify="space-between">
          <Text c="dimmed">Delivery Charge</Text>

          <Text fw={700}>₹{delivery.deliveryCharge || 0}</Text>
        </Group>

        <Divider my="md" />

        <Textarea
          label="Delivery note"
          placeholder="Add delivery remarks..."
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />

        {status === "out_for_delivery" && (
          <TextInput
            mt="md"
            label="Delivery code"
            description="Ask the customer for the code sent to their notifications."
            inputMode="numeric"
            maxLength={8}
            value={otp}
            onChange={(event) => setOtp(event.currentTarget.value)}
          />
        )}

        {nextStatus[status] && (
          <Button fullWidth mt="md" loading={updating} disabled={status === "out_for_delivery" && otp.trim().length < 4} onClick={handleUpdate}>
            {`Mark as ${nextStatus[status].replaceAll("_", " ")}`}
          </Button>
        )}

        {status === "delivered" && (
          <Text c="green" fw={600} mt="md">
            Delivery completed successfully.
          </Text>
        )}
      </Card>
    </Stack>
  );
};

export default DeliveryDetails;
