import { Button, Group, Paper, Text, Title } from "@mantine/core";
import { Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { FEATURE_INFO } from "../../utils/plans";

// Shown in place of a page the store's plan doesn't include (or when the plan has expired).
export default function FeatureLocked({ reason, subscription }) {
  const expired = reason.type === "expired";
  const info = FEATURE_INFO[reason.feature];
  return (
    <Paper withBorder radius="lg" p="xl" ta="center" className="admin-panel" maw={620} mx="auto" mt="xl">
      <Lock size={30} aria-hidden="true" style={{ opacity: 0.7 }} />
      <Title order={2} mt="sm">{expired ? "Your plan has expired" : "This feature is locked"}</Title>
      <Text c="dimmed" mt={6} maw={460} mx="auto">
        {expired
          ? `Your ${subscription.planName} plan ended${subscription.expiresAt ? ` on ${new Date(subscription.expiresAt).toLocaleDateString("en-IN")}` : ""}, so this store is locked. Renew or choose a plan to unlock it again.`
          : `${info?.label || "This feature"} is included in the ${info?.plan || "a higher"} plan and above. You're on the ${subscription.effectivePlanName} plan.`}
      </Text>
      <Group justify="center" mt="lg">
        <Button component={Link} to="/admin/m/billing-upgrade-plan">{expired ? "Renew or choose a plan" : "View plans"}</Button>
        <Button component={Link} to="/admin" variant="default">Back to dashboard</Button>
      </Group>
    </Paper>
  );
}
