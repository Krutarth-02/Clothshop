import { Group, Text, Title } from "@mantine/core";

export default function PageHead({ title, subtitle, actions }) {
  return <Group justify="space-between" align="flex-start" mb="md" wrap="wrap"><div><Title order={2} className="admin-heading" size="h3">{title}</Title>{subtitle && <Text c="dimmed" size="sm">{subtitle}</Text>}</div>{actions}</Group>;
}
