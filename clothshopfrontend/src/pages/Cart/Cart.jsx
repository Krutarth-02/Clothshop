import { useState } from "react";
import { ActionIcon, Anchor, Breadcrumbs, Button, Container, Group, NumberInput, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { formatPrice } from "../../components/product/productOptions";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { useGetCartQuery, useRemoveFromCartMutation, useUpdateCartQuantityMutation } from "../../redux/auth/cartApi";
import { getSessionUserId } from "../../redux/api/baseQueryWithAuth";
import ProductCard from "../../components/common/ProductCard";
import ProductPreview from "../../components/common/ProductPreview";
import ProductLayoutToggle from "../../components/common/ProductLayoutToggle";
import useProductLayout from "../../hooks/useProductLayout";

const Cart = () => {
  const signedIn = Boolean(getSessionUserId());
  const [layout, setLayout] = useProductLayout();
  const [preview, setPreview] = useState(null);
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
  const quantityControl = (product, quantity, width = 124) => <Group gap={6} wrap="nowrap" aria-label={`Quantity controls for ${product.name}`}>
    <ActionIcon variant="default" size="md" aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1 || updating || removing} onClick={() => void changeQuantity(product._id, quantity - 1)}>
      <Minus size={14} />
    </ActionIcon>
    <NumberInput aria-label={`Quantity for ${product.name}`} min={1} max={product.stock} value={quantity} disabled={updating || removing} w={width} hideControls
      onChange={(value) => { const parsed = Number(value); if (Number.isInteger(parsed) && parsed >= 1 && parsed !== quantity) void changeQuantity(product._id, parsed); }} />
    <ActionIcon variant="default" size="md" aria-label={`Increase ${product.name} quantity`} disabled={updating || removing || (Number.isFinite(Number(product.stock)) && quantity >= Number(product.stock))} onClick={() => void changeQuantity(product._id, quantity + 1)}>
      <Plus size={14} />
    </ActionIcon>
  </Group>;

  return <Container component="main" size="lg" py={{ base: 32, md: 56 }} mih="60vh">
    <Breadcrumbs mb="xl"><Anchor component={Link} to="/" c="dimmed">Home</Anchor><Text>Shopping bag</Text></Breadcrumbs>
    <Group justify="space-between" mb="xl"><div><Title order={1} fw={500}>Your shopping bag</Title><Text size="sm" c="dimmed" mt={5}>{cart?.totalItems || 0} items</Text></div>{signedIn && items.length > 0 && <ProductLayoutToggle value={layout} onChange={setLayout} />}</Group>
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
          {layout === "grid" ? <SimpleGrid cols={{ base: 2, xs: 2, md: 3, lg: 3, xl: 4 }} spacing={{ base: "sm", md: "md" }} verticalSpacing={{ base: 14, md: 20 }}>{items.map(({ product, quantity, subtotal }) => product && <ProductCard key={product._id} product={product} withBorder layout="grid" onPreview={setPreview}>
            <Group justify="space-between" align="center" p="sm" wrap="wrap">{quantityControl(product, quantity, 72)}<Text fw={600}>{formatPrice(subtotal)}</Text><Button variant="subtle" color="red" size="compact-sm" leftSection={<Trash2 size={14} />} loading={removing} disabled={updating} onClick={() => void removeItem(product._id)}>Remove</Button></Group>
          </ProductCard>)}</SimpleGrid> : <Stack gap="md">{items.map(({ product, quantity, subtotal }) => product && <ProductCard key={product._id} product={product} withBorder layout="list" onPreview={setPreview}>
            <Group justify="space-between" align="center" p="sm" wrap="wrap">{quantityControl(product, quantity)}<Text fw={600}>{formatPrice(subtotal)}</Text><Button variant="subtle" color="red" size="compact-sm" leftSection={<Trash2 size={14} />} loading={removing} disabled={updating} onClick={() => void removeItem(product._id)}>Remove</Button></Group>
          </ProductCard>)}</Stack>}
          <Paper withBorder radius="md" p="lg">
            <Group justify="space-between"><Text fw={600}>Subtotal</Text><Text fw={700} size="lg">{formatPrice(cart?.totalAmount || 0)}</Text></Group>
            <Button component={Link} to="/checkout" color="dark" fullWidth mt="md" rightSection={<ArrowRight size={16} />}>Continue to checkout</Button>
          </Paper>
        </Stack>}
    <ProductPreview product={preview} onClose={() => setPreview(null)} />
  </Container>;
};

export default Cart;
