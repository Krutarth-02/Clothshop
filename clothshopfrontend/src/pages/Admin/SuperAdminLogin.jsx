import { useState } from "react";
import { Anchor, Stack, Text } from "@mantine/core";
import { KeyRound, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useFormik } from "formik";
import toast from "react-hot-toast";
import AuthLayout from "../../components/common/AuthLayout";
import { AuthField, AuthSubmit } from "../../components/common/AuthControls";
import { api } from "../../redux/api/api";
import { storeSessionHints } from "../../redux/api/baseQueryWithAuth";
import { useLoginSuperAdminMutation } from "../../redux/auth/authApi";

export default function SuperAdminLogin() {
  const [login, { isLoading }] = useLoginSuperAdminMutation();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const formik = useFormik({
    initialValues: { email: "", password: "" },
    validate: (values) => {
      const errors = {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
      if (!values.password) errors.password = "Password is required.";
      return errors;
    },
    onSubmit: async (values) => {
      setError("");
      try {
        const response = await login({ email: values.email.trim(), password: values.password }).unwrap();
        if (response.data?.role !== "superadmin") throw new Error("This account is not a super admin.");
        storeSessionHints(response.data);
        dispatch(api.util.resetApiState());
        toast.success(response.message || "Super admin signed in.");
        navigate("/superadmin", { replace: true });
      } catch (requestError) {
        setError(requestError?.data?.message || requestError?.message || "Unable to sign in. Check your credentials.");
      }
    },
  });

  return (
    <AuthLayout compact title="Super admin sign in." description="Sign in with the super admin credentials configured for this store.">
      <form onSubmit={formik.handleSubmit}>
        <Stack gap={16}>
          <AuthField formik={formik} label="Super admin email" name="email" autoComplete="username" icon={<Mail size={18} />} />
          <AuthField formik={formik} password label="Password" name="password" autoComplete="current-password" icon={<KeyRound size={18} />} />
          {error && <Text role="alert" c="red" size="sm">{error}</Text>}
          <AuthSubmit loading={isLoading || formik.isSubmitting}>Sign in securely</AuthSubmit>
          <Text ta="center" size="sm" c="dimmed">Super admin credentials are managed by the store owner.</Text>
        </Stack>
      </form>
      <Anchor component={Link} to="/" c="dimmed" size="sm" mt="lg" display="block">Back to storefront</Anchor>
    </AuthLayout>
  );
}
