import { ActionIcon, Group, Tooltip } from "@mantine/core";
import { LayoutGrid, List } from "lucide-react";
export default function ProductLayoutToggle({ value, onChange }) {
  return <Group gap={4} aria-label="Product layout">
    <Tooltip label="Grid view"><ActionIcon variant={value === "grid" ? "light" : "subtle"} color={value === "grid" ? "dark" : "gray"} aria-label="Grid view" aria-pressed={value === "grid"} onClick={() => onChange("grid")}><LayoutGrid size={17} /></ActionIcon></Tooltip>
    <Tooltip label="List view"><ActionIcon variant={value === "list" ? "light" : "subtle"} color={value === "list" ? "dark" : "gray"} aria-label="List view" aria-pressed={value === "list"} onClick={() => onChange("list")}><List size={18} /></ActionIcon></Tooltip>
  </Group>;
}
