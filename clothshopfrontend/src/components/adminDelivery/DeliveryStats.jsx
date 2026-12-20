import { createElement } from "react";
import { Paper, SimpleGrid } from "@mantine/core";

// stats: [{ label, value, note, tone, icon }]
export default function DeliveryStats({ stats = [] }) {
  return <SimpleGrid cols={{ base: 1, xs: 2, xl: stats.length > 3 ? 4 : 3 }} spacing="md" className="admin-stat-grid">
    {stats.map(({ label, value, note, tone = "blue", icon }) => <Paper key={label} className={`admin-stat-card tone-${tone}`} withBorder>
      {icon && <span className="admin-stat-icon">{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>}
      <div className="admin-stat-copy"><div className="admin-stat-label">{label}</div><div className="admin-stat-figure">{value}</div>{note && <div className="admin-stat-sub">{note}</div>}</div>
    </Paper>)}
  </SimpleGrid>;
}
