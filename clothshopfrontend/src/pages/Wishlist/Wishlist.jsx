import { Anchor, Breadcrumbs, Button, Container, Group, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

const Wishlist = () => (
  <Container component="main" py={{ base: 28, md: 48 }} mih="65vh" style={{ overflowWrap: "anywhere" }}>
    <Breadcrumbs>
      <Anchor component={Link} to="/" size="sm" c="dimmed">Home</Anchor>
      <Text size="sm">Wishlist</Text>
    </Breadcrumbs>
    <Group justify="space-between" align="flex-start" mb={32}>
      <Text size="sm" c="dimmed">0 saved products.</Text>
    </Group>
    <Paper withBorder radius="md" p={{ base: 28, md: 56 }}>
      <Stack align="center" ta="center" gap="lg">
        <ThemeIcon size={68} radius="xl" variant="light" color="red"><Heart size={30} strokeWidth={1.5} /></ThemeIcon>
        <Title order={2} size={26} fw={500}>Save something you love.</Title>
        <Button component={Link} to="/shop" color="dark" leftSection={<ShoppingBag size={17} />}>
          Explore the collection
        </Button>
      </Stack>
    </Paper>
  </Container>
);

export default Wishlist;
