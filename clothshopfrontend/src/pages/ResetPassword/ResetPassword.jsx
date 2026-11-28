import {
  AuthField,
  AuthSubmit,
  AuthBackLink,
  RecoveryPrompt,
} from "../../components/common/AuthControls";
import { useFormik } from "formik";
import { Stack } from "@mantine/core";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Lock } from "lucide-react";

import { useResetPasswordMutation } from "../../redux/auth/authApi";
import AuthLayout from "../../components/common/AuthLayout";

const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;
  const verified = location.state?.verified === true;

  const [resetpassword, { isLoading }] = useResetPasswordMutation();

  const formik = useFormik({
    initialValues: { password: "" },
    validate: (values) => values.password.length < 8 ? { password: "Use at least 8 characters." } : {},
    onSubmit: async ({ password }) => {
    try {
      const res = await resetpassword({
        email,
        password,
      }).unwrap();

      toast.success(res.message);

      navigate("/login");
    } catch (error) {
      toast.error(error?.data?.message || "Failed to reset password");
    }
    },
  });

  if (!email || !verified) {
    return (
      <RecoveryPrompt
        title="Recover your account."
        description="Enter your email and verify the code we send before choosing a new password."
      >
        Start password recovery
      </RecoveryPrompt>
    );
  }

  return (
    <AuthLayout
      title="Set a new password."
      description="Choose a new password to finish recovering your HIFASHOPNHUB account."
    >
      <form onSubmit={formik.handleSubmit}>
        <Stack gap={20}>
          <AuthField
            password
            autoComplete="new-password"
            label="New password"
            required
            minLength={8}
            maxLength={72}
            formik={formik}
            name="password"
            icon={<Lock size={18} color="#999" />}
          />

          <AuthSubmit
            disabled={!formik.values.password || isLoading}
            variant={!formik.values.password ? "light" : "filled"}

            loading={isLoading}
          >
            Save password
          </AuthSubmit>
        </Stack>
      </form>
      <AuthBackLink />
    </AuthLayout>
  );
};

export default ResetPassword;
