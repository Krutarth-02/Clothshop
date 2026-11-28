import { Anchor, Breadcrumbs, Button, Container, Group, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import ProductCard from "../../components/common/ProductCard";
import LoadingState from "../../components/common/Loader";
import ErrorAlert from "../../components/common/ErrorAlert";
import { useGetWishlistQuery, useRemoveFromWishlistMutation } from "../../redux/auth/wishlistApi";
import { getSessionUserId } from "../../redux/api/baseQueryWithAuth";
import ProductLayoutToggle from "../../components/common/ProductLayoutToggle";
import useProductLayout from "../../hooks/useProductLayout";

const Wishlist = () => {
  const signedIn = Boolean(getSessionUserId());
  const [layout, setLayout] = useProductLayout();
  const { currentData, isLoading, isError, refetch } = useGetWishlistQuery(undefined, { skip: !signedIn });
  const [remove] = useRemoveFromWishlistMutation();
  const products = currentData?.wishlist?.products || [];
  const removeProduct = async (id) => {
    try { await remove(id).unwrap(); toast.success("Removed from wishlist."); }
    catch (error) { toast.error(error?.data?.message || "Unable to update wishlist."); }
  };

  return <Container component="main" py={{ base: 28, md: 48 }} mih="65vh" style={{ overflowWrap: "anywhere" }}>
    <Breadcrumbs>
      <Anchor component={Link} to="/" size="sm" c="dimmed">Home</Anchor>
      <Text size="sm">Wishlist</Text>
    </Breadcrumbs>
    <Group justify="space-between" align="flex-end" mb={32}>
      <div><Title order={1} fw={500} mt="md">Wishlist</Title><Text size="sm" c="dimmed" mt="xs">{products.length} saved {products.length === 1 ? "product" : "products"}.</Text></div>
      {signedIn && products.length > 0 && <ProductLayoutToggle value={layout} onChange={setLayout} />}
    </Group>
    {!signedIn ? <Paper withBorder radius="md" p={{ base: 28, md: 56 }}><Stack align="center" ta="center" gap="lg">
      <Title order={2} size={26} fw={500}>Sign in to save your favourites.</Title>
      <Button component={Link} to="/login" color="dark">Sign in</Button>
    </Stack></Paper> : isLoading ? <LoadingState label="Loading your wishlist" /> : isError ?
      <ErrorAlert title="Wishlist could not load" onRetry={refetch} /> : products.length ?
        (layout === "grid" ? <SimpleGrid cols={{ base: 2, xs: 2, md: 3, lg: 3, xl: 4 }} spacing={{ base: "sm", md: "md" }} verticalSpacing={{ base: 14, md: 20 }}>{products.filter(Boolean).map((product) =>
          <ProductCard key={product._id} product={product} withBorder layout={layout}><Button fullWidth variant="subtle" color="red" leftSection={<Trash2 size={15} />} onClick={() => void removeProduct(product._id)}>Remove</Button></ProductCard>)}</SimpleGrid> : <Stack gap="md">{products.filter(Boolean).map((product) =>
          <ProductCard key={product._id} product={product} withBorder layout={layout}><Button variant="subtle" color="red" leftSection={<Trash2 size={15} />} onClick={() => void removeProduct(product._id)}>Remove</Button></ProductCard>)}</Stack>) : <Paper withBorder radius="md" p={{ base: 28, md: 56 }}>
      <Stack align="center" ta="center" gap="lg">
        <ThemeIcon size={68} radius="xl" variant="light" color="red"><Heart size={30} strokeWidth={1.5} /></ThemeIcon>
        <Title order={2} size={26} fw={500}>Save something you love.</Title>
        <Button component={Link} to="/shop" color="dark" leftSection={<ShoppingBag size={17} />}>
          Explore the collection
        </Button>
      </Stack>
      </Paper>}
  </Container>;
};

export default Wishlist;
