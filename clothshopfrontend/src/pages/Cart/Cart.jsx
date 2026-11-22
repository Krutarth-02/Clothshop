import { Anchor, Breadcrumbs, Button, Container, Group, Stack, Text, Title } from "@mantine/core";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

const Cart = () => (
  <Container component="main" py={{ base: 32, md: 56 }} mih="60vh" style={{ userSelect: "text", overflowWrap: "anywhere" }}>
    <Breadcrumbs mb={32}>
      <Anchor component={Link} to="/" size="sm" c="dimmed">Home</Anchor>
      <Anchor component={Link} to="/shop" size="sm" c="dimmed">Shop</Anchor>
      <Text size="sm">Cart</Text>
    </Breadcrumbs>
    <Group justify="space-between" mb={32} gap="md">
      <Text size="sm" c="dimmed">0 items</Text>
    </Group>
    <Stack align="center" ta="center" py={60} gap="lg">
      <ShoppingBag size={48} strokeWidth={1.2} />
      <Title order={2} fw={500} size={28}>Your bag is waiting for a little inspiration.</Title>
      <Text size="sm" c="dimmed">Explore the collection and choose something that feels like you.</Text>
      <Button component={Link} to="/shop" color="dark" radius={0} size="md" rightSection={<ArrowRight size={17} />}>
        Explore the collection
      </Button>
    </Stack>
  </Container>
);

export default Cart;
