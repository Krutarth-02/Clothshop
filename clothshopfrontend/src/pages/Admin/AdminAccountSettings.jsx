import { Alert, Anchor, Button, Container, FileInput, Group, Image, NavLink, Paper, PasswordInput, SimpleGrid, Stack, Text, TextInput, Textarea, Title } from "@mantine/core";
import { useFormik } from "formik";
import { useEffect, useMemo } from "react";
import { ArrowLeft, KeyRound, ShieldCheck, Store, UserRound } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { useChangePasswordMutation, useGetProfileQuery, useUpdateProfileMutation } from "../../redux/auth/authApi";
import { useGetMyWorkspacesQuery, useUpdateWorkspaceMutation } from "../../redux/auth/workspaceApi";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";

const sections = [
  { id: "profile", label: "Personal information", description: "Name and contact details", icon: <UserRound size={17} /> },
  { id: "security", label: "Sign-in & security", description: "Change your password", icon: <ShieldCheck size={17} /> },
  { id: "workspaces", label: "Workspaces", description: "Manage your store spaces", icon: <Store size={17} /> },
];

export default function AdminAccountSettings() {
  const { section } = useParams();
  const active = section || "profile";
  const { currentData, isLoading, isError, refetch } = useGetProfileQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();
  const { currentData: workspaceResponse, isLoading: workspacesLoading, isError: workspacesError, refetch: refetchWorkspaces } = useGetMyWorkspacesQuery();
  const [updateWorkspace, { isLoading: isSavingWorkspace }] = useUpdateWorkspaceMutation();
  const user = currentData?.data;
  const workspace = (workspaceResponse?.workspaces || workspaceResponse?.data || [])[0];
  const workspaceLogoUrl = useMemo(() => {
    const logo = workspace?.logo;
    if (!logo) return "";
    if (/^(https?:|data:|blob:)/i.test(logo)) return logo;
    const serverOrigin = apiBaseUrl.replace(/\/api\/?$/, "");
    return `${serverOrigin}${logo.startsWith("/") ? "" : "/"}${logo}`;
  }, [workspace?.logo]);

  const form = useFormik({
    enableReinitialize: true,
    initialValues: {
      fullName: user?.fullName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      city: user?.city || "",
      country: user?.country || "",
    },
    validate: (values) => {
      const errors = {};
      if (!values.fullName.trim()) errors.fullName = "Full name is required.";
      if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = "Enter a valid email address.";
      return errors;
    },
    onSubmit: async (values) => {
      try {
        const response = await updateProfile({ ...values, email: values.email.trim().toLowerCase() }).unwrap();
        form.resetForm({ values: { fullName: response.data.fullName || "", email: response.data.email || "", phone: response.data.phone || "", city: response.data.city || "", country: response.data.country || "" } });
        toast.success("Account details updated.");
      } catch (error) { toast.error(error?.data?.message || "Unable to update your account details."); }
    },
  });

  const formWorkspace = useFormik({
    enableReinitialize: true,
    initialValues: { name: workspace?.name || "", slug: workspace?.slug || "", description: workspace?.description || "", logoFile: null },
    validate: (values) => {
      const errors = {};
      if (!values.name.trim()) errors.name = "Workspace name is required.";
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug.trim().toLowerCase())) errors.slug = "Use lowercase letters, numbers, and hyphens.";
      if (values.logoFile && !["image/jpeg", "image/png", "image/webp"].includes(values.logoFile.type)) errors.logoFile = "Choose a JPG, PNG, or WEBP image.";
      if (values.logoFile && values.logoFile.size > 5 * 1024 * 1024) errors.logoFile = "Image must be 5 MB or smaller.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      if (!workspace?._id) return;
      const body = new FormData();
      body.append("name", values.name.trim());
      body.append("slug", values.slug.trim().toLowerCase());
      body.append("description", values.description.trim());
      if (values.logoFile) body.append("logo", values.logoFile);
      try {
        const response = await updateWorkspace({ workspaceId: workspace._id, body }).unwrap();
        actions.resetForm({ values: { name: response.workspace?.name || values.name.trim(), slug: response.workspace?.slug || values.slug.trim().toLowerCase(), description: response.workspace?.description || values.description.trim(), logoFile: null } });
        toast.success("Workspace settings updated.");
      } catch (error) { toast.error(error?.data?.message || "Unable to update workspace settings."); }
    },
  });
  const selectedLogoUrl = useMemo(() => formWorkspace.values.logoFile ? URL.createObjectURL(formWorkspace.values.logoFile) : "", [formWorkspace.values.logoFile]);
  useEffect(() => () => { if (selectedLogoUrl) URL.revokeObjectURL(selectedLogoUrl); }, [selectedLogoUrl]);

  const passwordForm = useFormik({
    initialValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    validate: (values) => {
      const errors = {};
      if (!values.currentPassword) errors.currentPassword = "Enter your current password.";
      if (values.newPassword.length < 8) errors.newPassword = "Use at least 8 characters.";
      if (values.newPassword !== values.confirmPassword) errors.confirmPassword = "The new passwords do not match.";
      return errors;
    },
    onSubmit: async (values, actions) => {
      try {
        await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword }).unwrap();
        actions.resetForm();
        toast.success("Password changed successfully.");
      } catch (error) { actions.setStatus(error?.data?.message || "Unable to change your password."); }
    },
  });

  if (!section) return <Navigate to="/admin/account/profile" replace />;
  if (!sections.some((item) => item.id === active)) return <Navigate to="/admin/account/profile" replace />;

  return <Container component="main" size="xl" py={{ base: 24, md: 40 }}>
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <div><Anchor component={Link} to="/admin" size="sm" c="dimmed" underline="never"><Group gap={6}><ArrowLeft size={14} />Back to dashboard</Group></Anchor><Title order={1} mt="sm" fw={600}>Account settings</Title><Text size="sm" c="dimmed" mt={4}>Manage your administrator profile and sign-in preferences.</Text></div>
        <div aria-hidden="true" style={{ display: "grid", width: 34, height: 34, placeItems: "center", border: "1px solid #e8e5ef", borderRadius: "50%", color: "white", background: "#8064cb", fontSize: 13, fontWeight: 650 }}>{(user?.fullName || "A").slice(0, 1).toUpperCase()}</div>
      </Group>
      {isLoading ? <LoadingState label="Loading account settings" /> : isError || !user ? <ErrorAlert title="Account details could not load" onRetry={refetch} /> : <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg" align="start">
        <Paper withBorder radius="md" p="md">
          <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb="sm">Account</Text>
          <Stack gap={5}>{sections.map((item) => <NavLink key={item.id} component={Link} to={`/admin/account/${item.id}`} active={active === item.id} label={item.label} description={item.description} leftSection={item.icon} color="dark" variant="light" />)}</Stack>
        </Paper>
        <div style={{ gridColumn: "span 2" }}>
          {active === "profile" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Title order={2} size="h3">Personal information</Title><Text size="sm" c="dimmed" mt={5} mb="lg">Update the details associated with your administrator account.</Text><form onSubmit={form.handleSubmit}><Stack gap="md"><TextInput label="Full name" autoComplete="name" required maxLength={200} {...form.getFieldProps("fullName")} error={form.touched.fullName && form.errors.fullName} /><TextInput label="Email address" type="email" autoComplete="email" required maxLength={254} {...form.getFieldProps("email")} error={form.touched.email && form.errors.email} /><TextInput label="Phone number" type="tel" autoComplete="tel" maxLength={100} {...form.getFieldProps("phone")} /><SimpleGrid cols={{ base: 1, sm: 2 }}><TextInput label="City" autoComplete="address-level2" maxLength={100} {...form.getFieldProps("city")} /><TextInput label="Country" autoComplete="country-name" maxLength={100} {...form.getFieldProps("country")} /></SimpleGrid><Group justify="flex-end"><Button type="submit" color="dark" loading={isSaving} disabled={!form.dirty}>Save changes</Button></Group></Stack></form></Paper>}
          {active === "security" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Group gap="sm"><KeyRound size={20} /><Title order={2} size="h3">Sign-in & security</Title></Group><Text size="sm" c="dimmed" mt={5} mb="lg">Choose a strong password that you don’t use elsewhere.</Text><form onSubmit={passwordForm.handleSubmit}><Stack gap="md"><Alert color="blue" variant="light">Your new password must contain at least 8 characters.</Alert>{passwordForm.status && <ErrorAlert message={passwordForm.status} />}<PasswordInput label="Current password" autoComplete="current-password" required maxLength={1024} {...passwordForm.getFieldProps("currentPassword")} error={passwordForm.touched.currentPassword && passwordForm.errors.currentPassword} /><PasswordInput label="New password" autoComplete="new-password" required minLength={8} maxLength={1024} {...passwordForm.getFieldProps("newPassword")} error={passwordForm.touched.newPassword && passwordForm.errors.newPassword} /><PasswordInput label="Confirm new password" autoComplete="new-password" required minLength={8} maxLength={1024} {...passwordForm.getFieldProps("confirmPassword")} error={passwordForm.touched.confirmPassword && passwordForm.errors.confirmPassword} /><Group justify="flex-end"><Button type="submit" color="dark" loading={isChangingPassword || passwordForm.isSubmitting}>Update password</Button></Group></Stack></form></Paper>}
          {active === "workspaces" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Group gap="sm"><Store size={20} /><Title order={2} size="h3">Workspace settings</Title></Group><Text size="sm" c="dimmed" mt={5} mb="lg">Update your store identity. The workspace dashboard stays at the main Admin route.</Text>{workspacesLoading ? <LoadingState label="Loading workspace settings" /> : workspacesError ? <ErrorAlert title="Workspace settings could not load" onRetry={refetchWorkspaces} /> : !workspace ? <Alert color="blue" variant="light">Create your workspace from the admin dashboard to manage its details here.</Alert> : <form onSubmit={formWorkspace.handleSubmit}><Stack gap="md"><Group align="center" gap="md">{(selectedLogoUrl || workspaceLogoUrl) ? <Image src={selectedLogoUrl || workspaceLogoUrl} alt={`${workspace.name} logo`} w={72} h={72} radius="md" fit="contain" /> : <div style={{ width: 72, height: 72, display: "grid", placeItems: "center", borderRadius: 12, background: "#f2edff", color: "#7752d7" }}><Store size={28} /></div>}<div><Text fw={600}>{workspace.name}</Text><Text size="sm" c="dimmed">/{workspace.slug}</Text></div></Group><FileInput label="Workspace logo" placeholder="Upload JPG, PNG, or WEBP" accept="image/jpeg,image/png,image/webp" clearable value={formWorkspace.values.logoFile} onChange={(file) => formWorkspace.setFieldValue("logoFile", file)} error={formWorkspace.touched.logoFile && formWorkspace.errors.logoFile} description="Maximum file size: 5 MB" /><TextInput label="Workspace name" required maxLength={100} {...formWorkspace.getFieldProps("name")} error={formWorkspace.touched.name && formWorkspace.errors.name} /><TextInput label="Workspace address" description="Lowercase letters, numbers, and hyphens." required maxLength={80} {...formWorkspace.getFieldProps("slug")} error={formWorkspace.touched.slug && formWorkspace.errors.slug} /><Textarea label="Description" maxLength={500} autosize minRows={3} {...formWorkspace.getFieldProps("description")} /><Group justify="flex-end"><Button type="submit" color="dark" loading={isSavingWorkspace || formWorkspace.isSubmitting} disabled={!formWorkspace.dirty}>Save workspace</Button></Group></Stack></form>}</Paper>}
        </div>
      </SimpleGrid>}
    </Stack>
  </Container>;
}
