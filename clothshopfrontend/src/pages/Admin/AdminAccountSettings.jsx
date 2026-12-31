import { ActionIcon, Alert, Anchor, Breadcrumbs, Button, Container, FileButton, FileInput, Grid, Group, Image, Paper, PasswordInput, SimpleGrid, Stack, Text, TextInput, Textarea, Title } from "@mantine/core";
import { useFormik } from "formik";
import { useEffect, useMemo } from "react";
import { ImagePlus, KeyRound, Moon, ShieldCheck, Store, Sun, Trash2, UserRound } from "lucide-react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import AccountSidebar from "../../components/common/AccountSidebar";
import UserAvatar from "../../components/common/UserAvatar";
import { useChangePasswordMutation, useGetProfileQuery, useLogoutMutation, useRemoveProfilePictureMutation, useUpdateProfileMutation, useUpdateProfilePictureMutation } from "../../redux/auth/authApi";
import { useGetMyWorkspacesQuery, useUpdateWorkspaceMutation } from "../../redux/auth/workspaceApi";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";
import { clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import { api } from "../../redux/api/api";
import { useDispatch } from "react-redux";
import { pickWorkspace, useActiveWorkspaceId } from "../../hooks/useActiveWorkspace";

const adminSections = [
  { id: "profile", label: "Personal information", description: "Name and contact details", icon: <UserRound size={17} /> },
  { id: "security", label: "Sign-in & security", description: "Change your password", icon: <ShieldCheck size={17} /> },
  { id: "workspaces", label: "Workspaces", description: "Manage your store spaces", icon: <Store size={17} /> },
];

export default function AdminAccountSettings({ colorScheme = "light", toggleColorScheme = () => {}, isSuperAdmin = false }) {
  const { section } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const basePath = isSuperAdmin ? "/superadmin" : "/admin";
  const sections = isSuperAdmin ? adminSections.filter((item) => item.id !== "workspaces") : adminSections;
  const active = section || "profile";
  const { currentData, isLoading, isError, refetch } = useGetProfileQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();
  const { currentData: workspaceResponse, isLoading: workspacesLoading, isError: workspacesError, refetch: refetchWorkspaces } = useGetMyWorkspacesQuery(undefined, { skip: isSuperAdmin });
  const [updateWorkspace, { isLoading: isSavingWorkspace }] = useUpdateWorkspaceMutation();
  const [updateProfilePicture, { isLoading: isUploadingImage }] = useUpdateProfilePictureMutation();
  const [removeProfilePicture, { isLoading: isRemovingImage }] = useRemoveProfilePictureMutation();
  const [logout, { isLoading: isSigningOut }] = useLogoutMutation();
  const user = currentData?.data;
  const activeWorkspaceId = useActiveWorkspaceId();
  const workspace = pickWorkspace(workspaceResponse?.workspaces || workspaceResponse?.data || [], activeWorkspaceId);
  const signOut = async () => {
    try { await logout().unwrap(); } catch (error) { if (error?.status !== 401) { toast.error(error?.data?.message || "Unable to sign out."); return; } }
    clearSessionHints(); dispatch(api.util.resetApiState()); navigate(isSuperAdmin ? "/superadmin/login" : "/admin/login", { replace: true });
  };
  const uploadImage = async (image) => {
    if (!image) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(image.type)) { toast.error("Choose a JPG, PNG, or WEBP image."); return; }
    if (image.size > 5 * 1024 * 1024) { toast.error("Image must be 5 MB or smaller."); return; }
    const body = new FormData(); body.append("image", image);
    try { await updateProfilePicture(body).unwrap(); toast.success("Profile image updated."); }
    catch (error) { toast.error(error?.data?.message || "Unable to upload the profile image."); }
  };
  const removeImage = async () => {
    try { await removeProfilePicture().unwrap(); toast.success("Profile image removed."); }
    catch (error) { toast.error(error?.data?.message || "Unable to remove the profile image."); }
  };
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

  if (!section) return <Navigate to={`${basePath}/account/profile`} replace />;
  if (!sections.some((item) => item.id === active)) return <Navigate to={`${basePath}/account/profile`} replace />;

  return <Container component="main" fluid px={{ base: 12, sm: 22, lg: 30 }} py={{ base: 20, md: 30 }} mih="100vh" style={{ width: "100%", maxWidth: "none", boxSizing: "border-box" }}>
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <Breadcrumbs separator="/" aria-label="Breadcrumb"><Anchor component={Link} to={basePath} c="dimmed" size="md">Dashboard</Anchor><Text size="md">My profile</Text></Breadcrumbs>
        <ActionIcon variant="default" aria-label={`Switch to ${colorScheme === "dark" ? "light" : "dark"} theme`} onClick={toggleColorScheme}>{colorScheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</ActionIcon>
      </Group>
      {isLoading ? <LoadingState label="Loading account settings" /> : isError || !user ? <ErrorAlert title="Account details could not load" onRetry={refetch} /> : <Grid gutter={{ base: 24, lg: 40 }} align="flex-start">
        <Grid.Col span={{ base: 12, md: 4, lg: 3 }}>
          <AccountSidebar
            user={user}
            profileActions={<Stack gap="xs" mt="sm"><Text size="xs" c="dimmed">JPG, PNG, or WEBP · up to 5 MB</Text><Group gap="xs" wrap="wrap"><FileButton accept="image/jpeg,image/png,image/webp" disabled={isUploadingImage} onChange={uploadImage}>{(buttonProps) => <Button {...buttonProps} type="button" size="xs" color="dark" leftSection={<ImagePlus size={14} />} loading={isUploadingImage}>Upload image</Button>}</FileButton>{user.image && <Button type="button" size="xs" variant="default" color="red" leftSection={<Trash2 size={14} />} onClick={removeImage} loading={isRemovingImage}>Remove</Button>}</Group></Stack>}
            active={active}
            onSelect={(id) => navigate(`${basePath}/account/${id}`)}
            onSignOut={signOut}
            signingOut={isSigningOut}
            items={sections.map((item) => ({ value: item.id, label: item.label, icon: item.icon }))}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 8, lg: 9 }} style={{ minWidth: 0 }}>
          {active === "profile" && <Paper withBorder radius="md" p={{ base: 20, sm: 32 }}><Title order={2} size={26} fw={500} mb="sm">Personal details</Title><Text size="sm" c="dimmed" mb="xl">Keep your account details up to date.</Text><form onSubmit={form.handleSubmit}><Stack gap="lg"><TextInput label="Full name" size="md" autoComplete="name" required maxLength={200} {...form.getFieldProps("fullName")} error={form.touched.fullName && form.errors.fullName} /><TextInput label="Email address" size="md" type="email" autoComplete="email" required maxLength={254} {...form.getFieldProps("email")} error={form.touched.email && form.errors.email} /><TextInput label="Phone number" size="md" type="tel" autoComplete="tel" maxLength={100} {...form.getFieldProps("phone")} /><SimpleGrid cols={{ base: 1, sm: 2 }}><TextInput label="City" size="md" autoComplete="address-level2" maxLength={100} {...form.getFieldProps("city")} /><TextInput label="Country" size="md" autoComplete="country-name" maxLength={100} {...form.getFieldProps("country")} /></SimpleGrid><Group justify="flex-end"><Button type="submit" color="dark" loading={isSaving} disabled={!form.dirty}>Save changes</Button></Group></Stack></form></Paper>}
          {active === "security" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Group gap="sm"><KeyRound size={20} /><Title order={2} size="h3">Sign-in & security</Title></Group><Text size="sm" c="dimmed" mt={5} mb="lg">Choose a strong password that you don’t use elsewhere.</Text><form onSubmit={passwordForm.handleSubmit}><Stack gap="md"><Alert color="blue" variant="light">Your new password must contain at least 8 characters.</Alert>{passwordForm.status && <ErrorAlert message={passwordForm.status} />}<PasswordInput label="Current password" autoComplete="current-password" required maxLength={1024} {...passwordForm.getFieldProps("currentPassword")} error={passwordForm.touched.currentPassword && passwordForm.errors.currentPassword} /><PasswordInput label="New password" autoComplete="new-password" required minLength={8} maxLength={1024} {...passwordForm.getFieldProps("newPassword")} error={passwordForm.touched.newPassword && passwordForm.errors.newPassword} /><PasswordInput label="Confirm new password" autoComplete="new-password" required minLength={8} maxLength={1024} {...passwordForm.getFieldProps("confirmPassword")} error={passwordForm.touched.confirmPassword && passwordForm.errors.confirmPassword} /><Group justify="flex-end"><Button type="submit" color="dark" loading={isChangingPassword || passwordForm.isSubmitting}>Update password</Button></Group></Stack></form></Paper>}
          {active === "workspaces" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Group gap="sm"><Store size={20} /><Title order={2} size="h3">Workspace settings</Title></Group><Text size="sm" c="dimmed" mt={5} mb="lg">Update your store identity. The workspace dashboard stays at the main Admin route.</Text>{workspacesLoading ? <LoadingState label="Loading workspace settings" /> : workspacesError ? <ErrorAlert title="Workspace settings could not load" onRetry={refetchWorkspaces} /> : !workspace ? <Alert color="blue" variant="light">Create your workspace from the admin dashboard to manage its details here.</Alert> : <form onSubmit={formWorkspace.handleSubmit}><Stack gap="md"><Group align="center" gap="md">{(selectedLogoUrl || workspaceLogoUrl) ? <Image src={selectedLogoUrl || workspaceLogoUrl} alt={`${workspace.name} logo`} w={72} h={72} radius="md" fit="contain" /> : <div style={{ width: 72, height: 72, display: "grid", placeItems: "center", borderRadius: 12, background: "#f6f6f6", color: "#959595" }}><Store size={28} /></div>}<div><Text fw={600}>{workspace.name}</Text><Text size="sm" c="dimmed">/{workspace.slug}</Text></div></Group><FileInput label="Workspace logo" placeholder="Upload JPG, PNG, or WEBP" accept="image/jpeg,image/png,image/webp" clearable value={formWorkspace.values.logoFile} onChange={(file) => formWorkspace.setFieldValue("logoFile", file)} error={formWorkspace.touched.logoFile && formWorkspace.errors.logoFile} description="Maximum file size: 5 MB" /><TextInput label="Workspace name" required maxLength={100} {...formWorkspace.getFieldProps("name")} error={formWorkspace.touched.name && formWorkspace.errors.name} /><TextInput label="Workspace address" description="Lowercase letters, numbers, and hyphens." required maxLength={80} {...formWorkspace.getFieldProps("slug")} error={formWorkspace.touched.slug && formWorkspace.errors.slug} /><Textarea label="Description" maxLength={500} autosize minRows={3} {...formWorkspace.getFieldProps("description")} /><Group justify="flex-end"><Button type="submit" color="dark" loading={isSavingWorkspace || formWorkspace.isSubmitting} disabled={!formWorkspace.dirty}>Save workspace</Button></Group></Stack></form>}</Paper>}
        </Grid.Col>
      </Grid>}
    </Stack>
  </Container>;
}
