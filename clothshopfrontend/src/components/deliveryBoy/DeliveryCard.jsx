import { Card, Group, Text, Button, Stack } from "@mantine/core";

import { useNavigate } from "react-router-dom";

import DeliveryStatusBadge from "./DeliveryStatusBadge";

const DeliveryCard = ({ delivery }) => {
  const navigate = useNavigate();

  return (
    <Card withBorder radius="md" padding="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>
            Order #{delivery.orderNumber || delivery.orderId}
          </Text>

          <DeliveryStatusBadge status={delivery.status} />
        </Group>

        <Text size="sm" c="dimmed">
          {delivery.customerName || "Customer"}
        </Text>

        <Text size="sm">
          {delivery.deliveryAddress?.address ||
            delivery.deliveryAddress?.street ||
            "Address unavailable"}
        </Text>

        <Group justify="space-between">
          <Text size="sm" c="dimmed">
            Delivery earnings
          </Text>

          <Text fw={700}>₹{delivery.deliveryCharge || 0}</Text>
        </Group>

        <Button
          fullWidth
          onClick={() => navigate(`/delivery-boy/deliveries/${delivery._id}`)}
        >
          View Details
        </Button>
      </Stack>
    </Card>
  );
};

export default DeliveryCard;
