import { Anchor, Breadcrumbs, Button, Container, Group, Image, NumberInput, Paper, Stack, Text, Title } from "@mantine/core";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { formatPrice } from "../../components/product/productOptions";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { useGetCartQuery, useRemoveFromCartMutation, useUpdateCartQuantityMutation } from "../../redux/auth/cartApi";
import { getSessionUserId } from "../../redux/api/baseQueryWithAuth";

const Cart = () => {
  const signedIn = Boolean(getSessionUserId());
  const { currentData, isLoading, isError, refetch } = useGetCartQuery(undefined, { skip: !signedIn });
  const [updateQuantity, { isLoading: updating }] = useUpdateCartQuantityMutation();
  const [remove, { isLoading: removing }] = useRemoveFromCartMutation();
  const cart = currentData?.cart;
  const items = cart?.items || [];
  const changeQuantity = async (productId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    try { await updateQuantity({ productId, quantity }).unwrap(); }
    catch (error) { toast.error(error?.data?.message || "Unable to update quantity."); }
  };
  const removeItem = async (productId) => {
    try {
      const result = await remove(productId).unwrap();
      toast.success(result.message || "Removed from your bag.");
    } catch (error) { toast.error(error?.data?.message || "Unable to remove this item."); }
  };

  return <Container component="main" size="lg" py={{ base: 32, md: 56 }} mih="60vh">
    <Breadcrumbs mb="xl"><Anchor component={Link} to="/" c="dimmed">Home</Anchor><Text>Shopping bag</Text></Breadcrumbs>
    <Group justify="space-between" mb="xl"><Title order={1} fw={500}>Your shopping bag</Title><Text c="dimmed">{cart?.totalItems || 0} items</Text></Group>
    {!signedIn ? <Stack align="center" py={64} gap="lg"><ShoppingBag size={46} />
      <Title order={2} size="h3">Sign in to see your shopping bag.</Title>
      <Button component={Link} to="/login" color="dark">Sign in</Button>
    </Stack> : isLoading ? <LoadingState label="Loading your shopping bag" /> : isError ?
      <ErrorAlert title="Your shopping bag could not load" onRetry={refetch} /> : !items.length ?
        <Stack align="center" ta="center" py={64} gap="lg">
          <ShoppingBag size={46} strokeWidth={1.3} />
          <Title order={2} size="h3" fw={500}>Your bag is waiting for a little inspiration.</Title>
          <Button component={Link} to="/shop" color="dark" rightSection={<ArrowRight size={17} />}>Explore the collection</Button>
        </Stack> : <Stack gap="lg">
          {items.map(({ product, quantity, subtotal }) => product && <Paper key={product._id} withBorder radius="md" p="md">
            <Group wrap="nowrap" align="center">
              <Image src={product.image || product.images?.[0] || null} alt={product.name} w={80} h={100} radius="sm" />
              <Stack gap={5} style={{ flex: 1, minWidth: 0 }}>
                <Anchor component={Link} to={`/product/${product._id}`} fw={600} c="var(--mantine-color-text)">{product.name}</Anchor>
                <Text size="sm" c="dimmed">{formatPrice(product.price)}</Text>
                <NumberInput aria-label={`Quantity for ${product.name}`} min={1} max={product.stock} value={quantity}
                  disabled={updating || removing} w={100} onChange={(value) => {
                    const parsed = Number(value);
                    if (Number.isInteger(parsed) && parsed >= 1 && parsed !== quantity) void changeQuantity(product._id, parsed);
                  }} />
              </Stack>
              <Stack align="flex-end" gap="sm">
                <Text fw={600}>{formatPrice(subtotal)}</Text>
                <Button variant="subtle" color="red" size="compact-sm" leftSection={<Trash2 size={14} />}
                  loading={removing} disabled={updating} onClick={() => void removeItem(product._id)}>Remove</Button>
              </Stack>
            </Group>
          </Paper>)}
          <Paper withBorder radius="md" p="lg">
            <Group justify="space-between"><Text fw={600}>Subtotal</Text><Text fw={700} size="lg">{formatPrice(cart?.totalAmount || 0)}</Text></Group>
          </Paper>
        </Stack>}
  </Container>;
};

export default Cart;
