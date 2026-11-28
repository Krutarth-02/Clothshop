import { Anchor, Breadcrumbs, Button, Container, Group, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import ProductCard from "../../components/common/ProductCard";
import LoadingState from "../../components/common/Loader";
import ErrorAlert from "../../components/common/ErrorAlert";
import { useGetWishlistQuery, useRemoveFromWishlistMutation } from "../../redux/auth/wishlistApi";
import { getSessionUserId } from "../../redux/api/baseQueryWithAuth";

const Wishlist = () => {
  const signedIn = Boolean(getSessionUserId());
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
    <Group justify="space-between" align="flex-start" mb={32}>
      <Text size="sm" c="dimmed">{products.length} saved {products.length === 1 ? "product" : "products"}.</Text>
    </Group>
    {!signedIn ? <Paper withBorder radius="md" p={{ base: 28, md: 56 }}><Stack align="center" ta="center" gap="lg">
      <Title order={2} size={26} fw={500}>Sign in to save your favourites.</Title>
      <Button component={Link} to="/login" color="dark">Sign in</Button>
    </Stack></Paper> : isLoading ? <LoadingState label="Loading your wishlist" /> : isError ?
      <ErrorAlert title="Wishlist could not load" onRetry={refetch} /> : products.length ?
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="md">{products.filter(Boolean).map((product) =>
          <Stack key={product._id} gap="xs"><ProductCard product={product} />
            <Button variant="subtle" color="red" leftSection={<Trash2 size={15} />} onClick={() => void removeProduct(product._id)}>
              Remove
            </Button>
          </Stack>)}</SimpleGrid> : <Paper withBorder radius="md" p={{ base: 28, md: 56 }}>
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
