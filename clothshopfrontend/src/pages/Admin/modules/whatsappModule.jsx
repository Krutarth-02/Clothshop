import { useState } from "react";
import { Alert, Badge, Button, Group, List, Stack, Table, Text, TextInput } from "@mantine/core";
import { CheckCircle2, MessageCircle, Send, Users } from "lucide-react";
import toast from "react-hot-toast";
import { useGetWhatsAppMessagesQuery, useGetWhatsAppStatusQuery, useSendWhatsAppTestMutation } from "../../../redux/auth/whatsappApi";
import { ModuleBoundary, ModuleHeader, Panel, StatGrid } from "./ui";

export function WhatsAppIntegration() {
  const { data: response, isLoading, isError, refetch } = useGetWhatsAppStatusQuery();
  const { data: logResponse } = useGetWhatsAppMessagesQuery();
  const messages = logResponse?.data || [];
  const [sendTest, { isLoading: sending }] = useSendWhatsAppTestMutation();
  const [phone, setPhone] = useState("");
  const status = response?.data || {};

  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = await sendTest({ phone: phone.trim() }).unwrap();
      toast.success(result.message);
    } catch (error) {
      toast.error(error?.data?.message || "Could not send the test message.");
    }
  };

  return <ModuleBoundary data={{ loading: isLoading, error: isError, refetch }}>
    <ModuleHeader eyebrow="Integrations" title="WhatsApp Integration" subtitle="Customers who tick the WhatsApp box at checkout get an order-received message on the mobile number they enter." />
    <StatGrid stats={[
      { label: "Connection", value: status.configured ? "Connected" : "Not set up", tone: status.configured ? "sage" : "blue", icon: CheckCircle2, note: status.provider === "twilio" ? "Twilio" : "Meta Cloud API" },
      { label: "Message template", value: status.template || (status.provider === "twilio" ? "Twilio" : "—"), tone: "blue", icon: MessageCircle, note: status.usingTestTemplate ? "Test template (hello_world)" : "Order received" },
      { label: "Customers opted in", value: status.optedInCustomers ?? 0, tone: "sage", icon: Users },
      { label: "Messages sent / failed", value: `${status.sent ?? 0} / ${status.failed ?? 0}`, tone: "blue", icon: Send },
    ]} />
    {status.usingTestTemplate && <Alert color="yellow" mb="md" title="Test template in use">Customers receive Meta's generic "Hello World". Create and approve the <b>order_created</b> template, then remove <b>WHATSAPP_ORDER_TEMPLATE</b> from the server settings.</Alert>}
    {!status.configured && <Alert color="red" mb="md" title="WhatsApp is not connected">Add the WhatsApp values to the server settings and restart the backend. Orders still work; messages are skipped.</Alert>}
    <Panel title="How it works" subtitle="Nothing to configure per order.">
      <List size="sm" spacing={6}>
        <List.Item>The message goes to the customer's mobile number from the delivery details.</List.Item>
        <List.Item>It is sent only when the customer leaves <b>Send my order updates on WhatsApp</b> ticked.</List.Item>
        <List.Item>Sending runs in the background, so a WhatsApp problem never blocks an order.</List.Item>
      </List>
    </Panel>
    <Panel title="Send a test message" subtitle="Sends one real message with sample order details.">
      <form onSubmit={submit}><Stack gap="sm" maw={420}>
        <TextInput label="Mobile number" placeholder="10-digit WhatsApp number" value={phone} onChange={(e) => setPhone(e.currentTarget.value)} maxLength={14} inputMode="tel" />
        <Group><Button type="submit" loading={sending} disabled={!status.configured || phone.trim().length < 10} leftSection={<Send size={16} />}>Send test</Button>
          <Badge variant="light" color="gray">Meta test numbers only reach verified recipients</Badge></Group>
        <Text size="xs" c="dimmed">The number must be on WhatsApp.</Text>
      </Stack></form>
    </Panel>
    <Panel title="Recent messages" subtitle="Last 50 order messages.">
      {messages.length === 0 ? <Text size="sm" c="dimmed">No messages yet. They appear here after customers place orders.</Text> :
        <Table.ScrollContainer minWidth={560}><Table verticalSpacing="xs" fz="sm"><Table.Thead><Table.Tr><Table.Th>Order</Table.Th><Table.Th>Customer</Table.Th><Table.Th>Phone</Table.Th><Table.Th>Status</Table.Th><Table.Th>When</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{messages.map((m) => <Table.Tr key={m._id}><Table.Td>{m.orderNumber || "—"}</Table.Td><Table.Td>{m.customerName || "—"}</Table.Td><Table.Td>{m.phone}</Table.Td>
            <Table.Td><Badge variant="light" size="sm" color={m.status === "sent" ? "teal" : m.status === "failed" ? "red" : "gray"} title={m.error || ""}>{m.status}</Badge></Table.Td><Table.Td>{new Date(m.createdAt).toLocaleString()}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>}
    </Panel>
  </ModuleBoundary>;
}
