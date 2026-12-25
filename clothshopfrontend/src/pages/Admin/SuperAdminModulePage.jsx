import { Button, Paper, Text, Title } from "@mantine/core";
import { Hammer } from "lucide-react";
import { Link } from "react-router-dom";
import { findNavItem } from "./superAdminNav";
import { superAdminModules } from "./modules/superAdminModules";
import ModuleErrorBoundary from "./modules/ModuleErrorBoundary";

// Renders the working module for a menu item, or an honest "Coming soon" page when it isn't built yet.
export default function SuperAdminModulePage({ slug }) {
  const Module = superAdminModules[slug];
  if (Module) return <ModuleErrorBoundary key={slug}><div className="admin-content" style={{ padding: 0 }}><Module /></div></ModuleErrorBoundary>;
  const match = findNavItem(slug);
  return (
    <Paper withBorder radius="md" p="xl" ta="center">
      <Hammer size={28} aria-hidden="true" style={{ opacity: 0.6 }} />
      <Text size="xs" c="dimmed" mt="sm" style={{ letterSpacing: 1.5 }}>{(match?.scope || "SUPER ADMIN").toUpperCase()}</Text>
      <Title order={2} size="h3" mt={4}>{match?.item.label || "Page not found"}</Title>
      <Text fw={600} mt="md">{match ? "Coming soon" : "Nothing here"}</Text>
      <Text size="sm" c="dimmed" maw={440} mx="auto" mt={4}>
        {match ? `${match.item.label} isn't available in this version of the platform. Menu items without a “SOON” tag work today.` : "Pick another item from the menu."}
      </Text>
      <Button component={Link} to="/superadmin" variant="default" mt="lg">Back to dashboard</Button>
    </Paper>
  );
}
