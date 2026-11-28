import { Button, Container, Grid, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { api } from "../../redux/api/api";
import { clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import { useLogoutMutation } from "../../redux/auth/authApi";
import { useGetSuperAdminDashboardQuery } from "../../redux/auth/superAdminApi";

const metrics = [
  ["totalUsers", "Customers"],
  ["totalAdmins", "Admins"],
  ["totalWorkspaces", "Workspaces"],
  ["activeWorkspaces", "Active workspaces"],
  ["totalProducts", "Products"],
  ["activeProducts", "Active products"],
];

export default function SuperAdminDashboard() {
  const { currentData, isLoading, isError, refetch } = useGetSuperAdminDashboardQuery();
  const [logout, { isLoading: isSigningOut }] = useLogoutMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const signOut = async () => {
    try { await logout().unwrap(); }
    catch (error) {
      if (error?.status !== 401) {
        toast.error(error?.data?.message || "Unable to sign out.");
        return;
      }
    }
    clearSessionHints();
    dispatch(api.util.resetApiState());
    navigate("/superadmin/login", { replace: true });
  };
  const data = currentData?.data;

  return <Container component="main" size="lg" py={{ base: 32, md: 56 }}>
    <Stack gap="xl">
      <Stack gap="md">
        <GroupLine title="Super admin dashboard" action={<Button variant="default" loading={isSigningOut} onClick={signOut}>Sign out</Button>} />
        <Text c="dimmed">Overview of users, admins, workspaces and products.</Text>
      </Stack>
      {isLoading ? <LoadingState label="Loading dashboard" /> : isError ?
        <ErrorAlert title="Dashboard could not load" onRetry={refetch} /> :
        <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
          {metrics.map(([key, label]) => <Paper key={key} withBorder radius="md" p="lg">
            <Text size="sm" c="dimmed">{label}</Text>
            <Title order={2} mt="xs">{data?.[key] ?? 0}</Title>
          </Paper>)}
        </SimpleGrid>}
    </Stack>
  </Container>;
}

function GroupLine({ title, action }) {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
    <Title order={1} fw={500}>{title}</Title>{action}
  </div>;
}
