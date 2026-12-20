import {
  Stack,
  Title,
  Card,
  Text,
  Group,
  Select,
  Table,
  Loader,
  Center,
} from "@mantine/core";

import { useState } from "react";

import { useGetEarningsQuery } from "../../features/deliveryBoy/deliveryBoyApi";

const DeliveryEarnings = () => {
  const [period, setPeriod] = useState("month");

  const { data, isLoading } = useGetEarningsQuery({
    period,
  });

  const earnings = data?.earnings || data?.data?.earnings || {};

  const transactions = earnings.transactions || [];

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between">
        <Title order={2}>My Earnings</Title>

        <Select
          value={period}
          onChange={setPeriod}
          data={[
            { label: "Today", value: "today" },
            { label: "This Week", value: "week" },
            { label: "This Month", value: "month" },
            { label: "This Year", value: "year" },
          ]}
          w={160}
        />
      </Group>

      <Card withBorder padding="lg">
        <Text c="dimmed" size="sm">
          Total Earnings
        </Text>

        <Title order={1} mt="xs">
          ₹{earnings.total || 0}
        </Title>
      </Card>

      <Group grow>
        <Card withBorder>
          <Text c="dimmed" size="sm">
            Completed Deliveries
          </Text>

          <Title order={3}>{earnings.completedDeliveries || 0}</Title>
        </Card>

        <Card withBorder>
          <Text c="dimmed" size="sm">
            Pending Payout
          </Text>

          <Title order={3}>₹{earnings.pendingPayout || 0}</Title>
        </Card>
      </Group>

      <Card withBorder>
        <Title order={4} mb="md">
          Earnings History
        </Title>

        <Table.ScrollContainer minWidth={500}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Order</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Amount</Table.Th>
              </Table.Tr>
            </Table.Thead>

            <Table.Tbody>
              {transactions.map((item) => (
                <Table.Tr key={item._id}>
                  <Table.Td>{item.orderNumber || item.orderId}</Table.Td>

                  <Table.Td>
                    {item.date ? new Date(item.date).toLocaleDateString() : "-"}
                  </Table.Td>

                  <Table.Td>₹{item.amount || 0}</Table.Td>
                </Table.Tr>
              ))}

              {transactions.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={3}>No earnings records found.</Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>
    </Stack>
  );
};

export default DeliveryEarnings;
