import { Alert, Anchor, Button, Container, Group, NavLink, Paper, PasswordInput, SimpleGrid, Stack, Text, TextInput, Title } from "@mantine/core";
import { useFormik } from "formik";
import { ArrowLeft, KeyRound, ShieldCheck, Store, UserRound } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { useChangePasswordMutation, useGetProfileQuery, useUpdateProfileMutation } from "../../redux/auth/authApi";
import "./adminDashboard.css";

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
  const user = currentData?.data;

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
        <div className="admin-avatar" aria-hidden="true">{(user?.fullName || "A").slice(0, 1).toUpperCase()}</div>
      </Group>
      {isLoading ? <LoadingState label="Loading account settings" /> : isError || !user ? <ErrorAlert title="Account details could not load" onRetry={refetch} /> : <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg" align="start">
        <Paper withBorder radius="md" p="md">
          <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb="sm">Account</Text>
          <Stack gap={5}>{sections.map((item) => <NavLink key={item.id} component={Link} to={`/admin/account/${item.id}`} active={active === item.id} label={item.label} description={item.description} leftSection={item.icon} color="dark" variant="light" />)}</Stack>
        </Paper>
        <div style={{ gridColumn: "span 2" }}>
          {active === "profile" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Title order={2} size="h3">Personal information</Title><Text size="sm" c="dimmed" mt={5} mb="lg">Update the details associated with your administrator account.</Text><form onSubmit={form.handleSubmit}><Stack gap="md"><TextInput label="Full name" autoComplete="name" required maxLength={200} {...form.getFieldProps("fullName")} error={form.touched.fullName && form.errors.fullName} /><TextInput label="Email address" type="email" autoComplete="email" required maxLength={254} {...form.getFieldProps("email")} error={form.touched.email && form.errors.email} /><TextInput label="Phone number" type="tel" autoComplete="tel" maxLength={100} {...form.getFieldProps("phone")} /><SimpleGrid cols={{ base: 1, sm: 2 }}><TextInput label="City" autoComplete="address-level2" maxLength={100} {...form.getFieldProps("city")} /><TextInput label="Country" autoComplete="country-name" maxLength={100} {...form.getFieldProps("country")} /></SimpleGrid><Group justify="flex-end"><Button type="submit" color="dark" loading={isSaving} disabled={!form.dirty}>Save changes</Button></Group></Stack></form></Paper>}
          {active === "security" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Group gap="sm"><KeyRound size={20} /><Title order={2} size="h3">Sign-in & security</Title></Group><Text size="sm" c="dimmed" mt={5} mb="lg">Choose a strong password that you don’t use elsewhere.</Text><form onSubmit={passwordForm.handleSubmit}><Stack gap="md"><Alert color="blue" variant="light">Your new password must contain at least 8 characters.</Alert>{passwordForm.status && <ErrorAlert message={passwordForm.status} />}<PasswordInput label="Current password" autoComplete="current-password" required maxLength={1024} {...passwordForm.getFieldProps("currentPassword")} error={passwordForm.touched.currentPassword && passwordForm.errors.currentPassword} /><PasswordInput label="New password" autoComplete="new-password" required minLength={8} maxLength={1024} {...passwordForm.getFieldProps("newPassword")} error={passwordForm.touched.newPassword && passwordForm.errors.newPassword} /><PasswordInput label="Confirm new password" autoComplete="new-password" required minLength={8} maxLength={1024} {...passwordForm.getFieldProps("confirmPassword")} error={passwordForm.touched.confirmPassword && passwordForm.errors.confirmPassword} /><Group justify="flex-end"><Button type="submit" color="dark" loading={isChangingPassword || passwordForm.isSubmitting}>Update password</Button></Group></Stack></form></Paper>}
          {active === "workspaces" && <Paper withBorder radius="md" p={{ base: 18, sm: 26 }}><Group gap="sm"><Store size={20} /><Title order={2} size="h3">Workspace settings</Title></Group><Text size="sm" c="dimmed" mt={5} mb="lg">Products, inventory, orders, and payments are managed inside your workspaces.</Text><Button component={Link} to="/admin" color="dark">Open workspace dashboard</Button></Paper>}
        </div>
      </SimpleGrid>}
    </Stack>
  </Container>;
}
