import { Button, Container, Stack, Title } from "@mantine/core";
import { Link } from "react-router-dom";

const Checkout = () => (
  <Container py={70}>
    <Stack align="center">
      <Title order={1} size={30}>Your bag is empty</Title>
      <Button component={Link} to="/shop">Explore the collection</Button>
    </Stack>
  </Container>
);

export default Checkout;
