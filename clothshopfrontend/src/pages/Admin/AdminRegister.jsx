import { Stack, Text } from "@mantine/core";
import { Lock, Mail, Phone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import toast from "react-hot-toast";
import AuthLayout from "../../components/common/AuthLayout";
import { AuthField, AuthSubmit } from "../../components/common/AuthControls";
import { useRegisterAdminMutation } from "../../redux/auth/authApi";

export default function AdminRegister() {
  const [registerAdmin, { isLoading }] = useRegisterAdminMutation();
  const navigate = useNavigate();
  const formik = useFormik({
    initialValues: { fullName: "", email: "", phone: "", password: "" },
    validate: (values) => {
      const errors = {};
      if (!values.fullName.trim()) errors.fullName = "Full name is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
      if (!values.phone.trim()) errors.phone = "Phone number is required.";
      if (values.password.length < 8 || new TextEncoder().encode(values.password).length > 72) {
        errors.password = "Use at least 8 characters and at most 72 bytes.";
      }
      return errors;
    },
    onSubmit: async (values, actions) => {
      try {
        const response = await registerAdmin({
          ...values,
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
        }).unwrap();
        toast.success(response.message || "Admin account created.");
        actions.resetForm();
        navigate("/admin/login", { replace: true });
      } catch (error) {
        toast.error(error?.data?.message || "Unable to create the admin account.");
      }
    },
  });

  return (
    <AuthLayout title="Create your admin account." description="Set up an administrator account to create and manage your store workspace.">
      <form onSubmit={formik.handleSubmit}>
        <Stack gap={18}>
          <AuthField formik={formik} label="Full name" name="fullName" autoComplete="name" icon={<User size={18} />} />
          <AuthField formik={formik} label="Email" name="email" autoComplete="email" icon={<Mail size={18} />} />
          <AuthField formik={formik} label="Phone number" name="phone" autoComplete="tel" icon={<Phone size={18} />} />
          <AuthField formik={formik} password label="Password" name="password" autoComplete="new-password" icon={<Lock size={18} />} />
          <AuthSubmit loading={formik.isSubmitting || isLoading}>Create admin account</AuthSubmit>
        </Stack>
      </form>
      <Text ta="center" size="sm" c="dimmed" mt="xl">
        Already registered? <Link to="/admin/login">Sign in</Link>
      </Text>
    </AuthLayout>
  );
}
