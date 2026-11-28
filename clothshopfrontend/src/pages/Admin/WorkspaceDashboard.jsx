import { Anchor, Badge, Breadcrumbs, Button, Container, Group, Image, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { ArrowLeft, Package } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { formatPrice } from "../../components/product/productOptions";
import { useGetWorkspaceProductsQuery } from "../../redux/auth/productApi";
import { useGetMyWorkspacesQuery } from "../../redux/auth/workspaceApi";

export default function WorkspaceDashboard() {
  const { workspaceId } = useParams();
  const {
    currentData: workspaceResponse,
    isLoading: workspacesLoading,
    isError: workspacesError,
    refetch: refetchWorkspaces,
  } = useGetMyWorkspacesQuery();
  const {
    currentData: productResponse,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useGetWorkspaceProductsQuery({ workspaceId }, { skip: !workspaceId });

  const workspaces = workspaceResponse?.workspaces || workspaceResponse?.data || [];
  const workspace = workspaces.find((item) => item._id === workspaceId);
  const products = productResponse?.products || [];

  if (workspacesLoading) return <LoadingState label="Loading workspace" />;
  if (workspacesError) return <Container size="lg" py="xl"><ErrorAlert title="Workspace could not load" onRetry={refetchWorkspaces} /></Container>;
  if (!workspace) {
    return <Container size="lg" py={{ base: 32, md: 56 }}>
      <ErrorAlert title="Workspace not found" message="This workspace is not available in your account." />
      <Button component={Link} to="/admin" mt="md" leftSection={<ArrowLeft size={16} />}>Back to workspaces</Button>
    </Container>;
  }

  return (
    <Container component="main" size="lg" py={{ base: 28, md: 48 }}>
      <Stack gap="xl">
        <Breadcrumbs>
          <Anchor component={Link} to="/admin" size="sm" c="dimmed">Your workspaces</Anchor>
          <Text size="sm">{workspace.name}</Text>
        </Breadcrumbs>

        <Paper withBorder radius="lg" p={{ base: 22, md: 36 }}>
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Stack gap="sm">
              <Badge variant="light" color={workspace.status === "suspended" ? "red" : "green"} w="fit-content">
                {workspace.status || "active"}
              </Badge>
              <Title order={1} fw={500}>{workspace.name}</Title>
              <Text c="dimmed">/{workspace.slug}</Text>
              {workspace.description && <Text maw={620}>{workspace.description}</Text>}
            </Stack>
            {workspace.logo && <Image src={workspace.logo} alt={`${workspace.name} logo`} w={76} h={76} fit="contain" radius="md" />}
          </Group>
        </Paper>

        <Stack gap="md">
          <Group justify="space-between" align="flex-end">
            <Stack gap={4}>
              <Text size="xs" c="dimmed" tt="uppercase" style={{ letterSpacing: 1.5 }}>Workspace catalogue</Text>
              <Title order={2} size="h3" fw={500}>Products</Title>
            </Stack>
            <Text size="sm" c="dimmed">{productResponse?.totalProducts ?? products.length} products</Text>
          </Group>
          {productsLoading ? <LoadingState label="Loading workspace products" /> : productsError ?
            <ErrorAlert title="Products could not load" onRetry={refetchProducts} /> : products.length ?
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                {products.map((product) => <Paper key={product._id} withBorder radius="md" p="md">
                  <Group wrap="nowrap" align="flex-start">
                    {product.image || product.images?.[0] ?
                      <Image src={product.image || product.images[0]} alt={product.name} w={72} h={88} radius="sm" /> :
                      <ThemeIcon w={72} h={88} radius="sm" color="gray" variant="light" style={{ flexShrink: 0 }}>
                        <Package size={24} />
                      </ThemeIcon>}
                    <Stack gap={5} style={{ minWidth: 0 }}>
                      <Text fw={600} lineClamp={2}>{product.name}</Text>
                      <Text size="sm" c="dimmed">{typeof product.category === "object" ? product.category?.name : product.category}</Text>
                      <Group justify="space-between"><Text size="sm">{formatPrice(product.price)}</Text><Text size="xs" c="dimmed">Stock {product.stock ?? 0}</Text></Group>
                    </Stack>
                  </Group>
                </Paper>)}
              </SimpleGrid> :
                <Paper withBorder radius="md" p={{ base: 28, md: 40 }}>
                  <Stack align="center" ta="center" gap="sm">
                    <ThemeIcon size={44} radius="xl" color="gray" variant="light"><Package size={22} /></ThemeIcon>
                    <Title order={3} size="h4" fw={500}>Your workspace is ready</Title>
                    <Text size="sm" c="dimmed" maw={420}>Products you add to this workspace will appear here.</Text>
                  </Stack>
                </Paper>}
        </Stack>

        <Button component={Link} to="/admin" variant="default" leftSection={<ArrowLeft size={16} />} w="fit-content">
          Back to workspaces
        </Button>
      </Stack>
    </Container>
  );
}
