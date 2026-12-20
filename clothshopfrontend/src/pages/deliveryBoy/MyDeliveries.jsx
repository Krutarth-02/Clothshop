import {
  Stack,
  Title,
  Text,
  SimpleGrid,
  Select,
  Loader,
  Center,
} from "@mantine/core";

import { useState } from "react";

import { useGetMyDeliveriesQuery } from "../../features/deliveryBoy/deliveryBoyApi";

import DeliveryCard from "../../components/deliveryBoy/DeliveryCard";

const MyDeliveries = () => {
  const [status, setStatus] = useState("all");

  const { data, isLoading } = useGetMyDeliveriesQuery({
    status: status === "all" ? undefined : status,
    limit: 50,
  });

  const deliveries = data?.deliveries || data?.data?.deliveries || [];

  return (
    <Stack gap="lg">
      <Title order={2}>My Deliveries</Title>

      <Text c="dimmed" size="sm">
        Manage your assigned delivery orders.
      </Text>

      <Select
        label="Filter by status"
        value={status}
        onChange={setStatus}
        data={[
          { label: "All Deliveries", value: "all" },
          { label: "Assigned", value: "assigned" },
          { label: "Accepted", value: "accepted" },
          { label: "Picked Up", value: "picked_up" },
          { label: "Out for Delivery", value: "out_for_delivery" },
          { label: "Delivered", value: "delivered" },
        ]}
        w={{ base: "100%", sm: 250 }}
      />

      {isLoading ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : deliveries.length === 0 ? (
        <Text c="dimmed">No deliveries found.</Text>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }}>
          {deliveries.map((delivery) => (
            <DeliveryCard key={delivery._id} delivery={delivery} />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
};

export default MyDeliveries;
