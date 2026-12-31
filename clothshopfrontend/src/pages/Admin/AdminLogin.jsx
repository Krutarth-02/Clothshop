import { useState } from "react";
import { Anchor, Stack, Text } from "@mantine/core";
import { Lock, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { useFormik } from "formik";
import AuthLayout from "../../components/common/AuthLayout";
import { AuthField, AuthSubmit } from "../../components/common/AuthControls";
import { api } from "../../redux/api/api";
import { storeSessionHints } from "../../redux/api/baseQueryWithAuth";
import { useLoginMutation } from "../../redux/auth/authApi";

export default function AdminLogin() {
  const [login, { isLoading }] = useLoginMutation();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const formik = useFormik({
    initialValues: { email: "", password: "", rememberMe: true },
    validate: (values) => {
      const errors = {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
      if (!values.password || values.password.length < 8) errors.password = "Password must be at least 8 characters.";
      return errors;
    },
    onSubmit: async (values) => {
      setError("");
      try {
      const response = await login({ email: values.email, password: values.password, rememberMe: true }).unwrap();
      if (response.data?.role !== "admin") {
        setError("This account does not have store administrator access.");
        return;
      }
      storeSessionHints(response.data);
      dispatch(api.util.resetApiState());
      toast.success("Signed in to the store workspace.");
      navigate("/admin/onboarding", { replace: true });
    } catch (requestError) {
      setError(requestError?.data?.message || "Unable to sign in. Check your details and try again.");
    }
    },
  });

  return (
    <AuthLayout compact title="Sign in to your workspace." description="Use your administrator account to manage your store workspace.">
      <form onSubmit={formik.handleSubmit}>
        <Stack gap={16}>
          <AuthField formik={formik} label="Email" name="email" autoComplete="username" icon={<Mail size={18} />} />
          <AuthField formik={formik} password label="Password" name="password" autoComplete="current-password" icon={<Lock size={18} />} />
          {error && <Text role="alert" c="red" size="sm">{error}</Text>}
          <AuthSubmit loading={isLoading || formik.isSubmitting}>Sign in</AuthSubmit>
          <Text ta="center" size="sm" c="dimmed">
            New admin? <Anchor component={Link} to="/admin/register" c="var(--mantine-color-text)">Create an admin account</Anchor>
          </Text>
        </Stack>
          </form>
    </AuthLayout>
  );
}
