import { useState } from "react";
import { Alert, Stack, Text } from "@mantine/core";
import { CheckCircle2, Lock, User } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useFormik } from "formik";
import toast from "react-hot-toast";
import AuthLayout from "../../components/common/AuthLayout";
import { AuthField, AuthSubmit } from "../../components/common/AuthControls";
import LoadingState from "../../components/common/Loader";
import { useAcceptInviteMutation, useGetInviteQuery } from "../../redux/auth/teamApi";

const ROLE_LABEL = { manager: "Manager", staff: "Staff", support: "Support", viewer: "Viewer" };

// Public page behind the link in the invitation email.
export default function TeamInvite() {
  const { token } = useParams();
  const { data, isLoading, isError } = useGetInviteQuery(token);
  const [accept, { isLoading: saving }] = useAcceptInviteMutation();
  const [done, setDone] = useState(false);
  const invite = data?.data;

  const formik = useFormik({
    initialValues: { fullName: invite?.fullName || "", password: "" },
    enableReinitialize: true,
    validate: (values) => {
      const errors = {};
      if (!invite?.hasAccount) {
        if (!values.fullName.trim()) errors.fullName = "Full name is required.";
        if (values.password.length < 8 || new TextEncoder().encode(values.password).length > 72) errors.password = "Use at least 8 characters and at most 72 bytes.";
      }
      return errors;
    },
    onSubmit: async (values) => {
      try {
        await accept({ token, fullName: values.fullName.trim(), password: values.password }).unwrap();
        setDone(true);
      } catch (error) {
        toast.error(error?.data?.message || "Unable to accept the invitation.");
      }
    },
  });

  if (isLoading) return <LoadingState label="Checking your invitation" />;
  if (isError || !invite) {
    return <AuthLayout compact title="This invitation is no longer valid." description="It may have expired or been cancelled. Ask the store owner to send you a new one."><Text ta="center" size="sm" c="dimmed"><Link to="/">Back to the store</Link></Text></AuthLayout>;
  }
  if (done) {
    return <AuthLayout compact title="You're on the team." description={`You joined ${invite.storeName} as ${ROLE_LABEL[invite.role] || invite.role}.`}>
      <Stack align="flex-start" gap="md"><CheckCircle2 size={36} /><Alert variant="light" color="gray">The store owner has been notified. Access to the admin panel for team members is being rolled out, so you will be able to sign in as soon as it is switched on for your role.</Alert><Link to="/">Go to the store</Link></Stack>
    </AuthLayout>;
  }
  return (
    <AuthLayout compact title={`Join ${invite.storeName}.`} description={`You were invited as ${ROLE_LABEL[invite.role] || invite.role}. ${invite.hasAccount ? "You already have an account with this email, so just confirm." : "Create your account to accept."}`}>
      <form onSubmit={formik.handleSubmit}>
        <Stack gap={16}>
          <AuthField label="Email" name="email" value={invite.email} readOnly />
          {!invite.hasAccount && <>
            <AuthField formik={formik} label="Full name" name="fullName" autoComplete="name" icon={<User size={18} />} />
            <AuthField formik={formik} password label="Choose a password" name="password" autoComplete="new-password" icon={<Lock size={18} />} />
          </>}
          <AuthSubmit loading={saving || formik.isSubmitting}>Accept invitation</AuthSubmit>
        </Stack>
      </form>
    </AuthLayout>
  );
}
