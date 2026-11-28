import {
  AuthField,
  AuthSubmit,
  AuthBackLink,
} from "../../components/common/AuthControls";
import { useFormik } from "formik";
import { Stack } from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Mail } from "lucide-react";

import { useForgotPasswordMutation } from "../../redux/auth/authApi";
import AuthLayout from "../../components/common/AuthLayout";

const ForgotPassword = () => {
  const [forgotpassword, { isLoading }] = useForgotPasswordMutation();
  const navigate = useNavigate();
  const formik = useFormik({
    initialValues: { email: "" },
    validate: (values) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) ? { email: "Enter a valid email address." } : {},
    onSubmit: async ({ email }) => {
    try {
      const res = await forgotpassword({ email: email.trim() }).unwrap();
      if (res.message) {
        toast.success(res.message);
        navigate("/verify-otp", { state: { email: email.trim() } });
      } else {
        toast.error("Failed to send reset link");
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to send verification code");
    }
    },
  });

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your email and we will send a code to help you get back in."
    >
      <form onSubmit={formik.handleSubmit}>
        <Stack gap={20}>
          <AuthField
            autoComplete="email"
            label="Email"
            formik={formik}
            name="email"
            icon={<Mail size={18} color="#999" />}
          />

          <AuthSubmit
            disabled={!formik.values.email || isLoading || !formik.isValid}
            variant={isLoading ? "light" : "filled"}
            loading={isLoading}
          >
            Send OTP
          </AuthSubmit>
        </Stack>
      </form>
      <AuthBackLink />
    </AuthLayout>
  );
};

export default ForgotPassword;
