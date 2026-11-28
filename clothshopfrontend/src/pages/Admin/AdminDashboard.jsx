import { useState } from "react";
import { Button, Container, Paper, SimpleGrid, Stack, Text, TextInput, Textarea, Title } from "@mantine/core";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useCreateWorkspaceMutation, useGetMyWorkspacesQuery } from "../../redux/auth/workspaceApi";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";

const initialValues = { name: "", slug: "", description: "", logo: "" };

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState("");
  const { currentData, isLoading, isError, refetch } = useGetMyWorkspacesQuery();
  const [createWorkspace, { isLoading: isCreating }] = useCreateWorkspaceMutation();
  const workspaces = currentData?.workspaces || currentData?.data || [];
  const update = (field) => (event) => {
    const { value } = event.currentTarget;
    setValues((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const result = await createWorkspace({ ...values, slug: values.slug.trim().toLowerCase() }).unwrap();
      setValues(initialValues);
      toast.success("Workspace created.");
      if (result.workspace?._id) navigate(`/admin/workspaces/${result.workspace._id}`);
    } catch (requestError) {
      setError(requestError?.data?.message || "Unable to create the workspace.");
    }
  };

  return (
    <Container component="main" size="lg" py={{ base: 32, md: 56 }}>
      <Stack gap="xl">
        <Stack gap={6}>
          <Text size="xs" c="dimmed" tt="uppercase" style={{ letterSpacing: 2 }}>Store administration</Text>
          <Title order={1} fw={500}>Your workspace</Title>
          <Text c="dimmed">Create a workspace to organize products for your store.</Text>
        </Stack>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg" align="start">
          <Paper withBorder radius="md" p="lg">
            <form onSubmit={submit}>
              <Stack>
                <Title order={2} size="h3">Create a workspace</Title>
                <TextInput label="Workspace name" required maxLength={100} value={values.name} onChange={update("name")} />
                <TextInput label="Workspace address" description="Use lowercase letters, numbers and hyphens." required
                  maxLength={80} value={values.slug} onChange={update("slug")} />
                <Textarea label="Description" maxLength={500} autosize minRows={3} value={values.description} onChange={update("description")} />
                <TextInput label="Logo URL" type="url" value={values.logo} onChange={update("logo")} />
                {error && <ErrorAlert message={error} />}
                <Button type="submit" color="dark" loading={isCreating}>Create workspace</Button>
              </Stack>
            </form>
          </Paper>
          <Stack>
            <Title order={2} size="h3">Existing workspaces</Title>
            {isLoading ? <LoadingState label="Loading workspaces" /> : isError ?
              <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> :
              workspaces.length ? workspaces.map((workspace) => (
                <Paper key={workspace._id} component={Link} to={`/admin/workspaces/${workspace._id}`} withBorder radius="md" p="md"
                  style={{ color: "inherit", textDecoration: "none" }}>
                  <Text fw={600}>{workspace.name}</Text>
                  <Text size="sm" c="dimmed">/{workspace.slug}</Text>
                  {workspace.description && <Text size="sm" mt="xs">{workspace.description}</Text>}
                </Paper>
              )) : <Text c="dimmed" size="sm">No workspaces yet.</Text>}
          </Stack>
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
