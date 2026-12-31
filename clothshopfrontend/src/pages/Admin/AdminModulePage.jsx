import { Button, Paper, Text, Title } from "@mantine/core";
import { Hammer } from "lucide-react";
import { Link } from "react-router-dom";
import { findNavItem } from "./adminNav";
import { adminModules } from "./modules/adminModules";
import ModuleErrorBoundary from "./modules/ModuleErrorBoundary";
import { useT } from "../../i18n/i18n";

// Renders the working module for a menu item, or an honest "Coming soon" page when it isn't built yet.
export default function AdminModulePage({ slug, workspace }) {
  const t = useT();
  const Module = adminModules[slug];
  if (Module) {
    if (!workspace) return <div className="admin-empty"><Text fw={600}>Create a workspace first</Text><Text size="sm" c="dimmed">This page needs a store to work with.</Text></div>;
    return <ModuleErrorBoundary key={`${slug}-${workspace._id}`}><Module workspace={workspace} /></ModuleErrorBoundary>;
  }
  const match = findNavItem(slug);
  return (
    <>
      <div className="admin-heading-row">
        <div>
          <Text className="admin-eyebrow">{t(match?.group.label || "ADMIN").toUpperCase()}</Text>
          <Title order={1} className="admin-heading">{t(match?.item.label || "Page not found")}</Title>
          <Text c="dimmed" size="sm">{match ? "This module is planned but not built yet." : "We couldn't find that page."}</Text>
        </div>
      </div>
      <Paper withBorder radius="lg" p="xl" ta="center" className="admin-panel">
        <div className="admin-empty">
          <Hammer size={28} aria-hidden="true" />
          <Text fw={600} mt="sm">{match ? t("Coming soon") : t("Nothing here")}</Text>
          <Text size="sm" c="dimmed" maw={420} mx="auto" mt={4}>
            {match ? `${match.item.label} isn't available in this version of the admin panel. Menu items without a “SOON” tag work today.` : "Pick another item from the menu."}
          </Text>
          <Button component={Link} to="/admin" variant="light" color="indigo" mt="lg">Back to dashboard</Button>
        </div>
      </Paper>
    </>
  );
}
