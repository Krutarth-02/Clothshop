import { createElement, useMemo, useState } from "react";
import { Badge, Button, Group, Pagination, Paper, SimpleGrid, Table, Text, TextInput, Title } from "@mantine/core";
import { ArrowDown, ArrowUp, Download, Search } from "lucide-react";
import ErrorAlert from "../../../components/common/ErrorAlert";
import LoadingState from "../../../components/common/Loader";
import { downloadCsv, titleCase } from "./helpers";
import { useT } from "../../../i18n/i18n";

export function ModuleHeader({ eyebrow, title, subtitle, actions }) {
  const t = useT();
  return <div className="admin-heading-row">
    <div>{eyebrow && <Text className="admin-eyebrow">{t(eyebrow).toUpperCase()}</Text>}<Title order={1} className="admin-heading">{t(title)}</Title>{subtitle && <Text c="dimmed" size="sm">{t(subtitle)}</Text>}</div>
    {actions && <Group gap="sm">{actions}</Group>}
  </div>;
}

export function StatGrid({ stats }) {
  return <SimpleGrid cols={{ base: 1, xs: 2, xl: Math.min(4, stats.length) }} spacing="md" className="admin-stat-grid" mb="md">
    {stats.map(({ label, value, note, tone = "blue", icon }) => <Paper key={label} className={`admin-stat-card tone-${tone}`} withBorder>
      {icon && <span className="admin-stat-icon">{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>}
      <div className="admin-stat-copy"><div className="admin-stat-label">{label}</div><div className="admin-stat-figure">{value}</div>{note && <div className="admin-stat-sub">{note}</div>}</div>
    </Paper>)}
  </SimpleGrid>;
}

export const StatusBadge = ({ value, colors = {} }) => <Badge variant="light" color={colors[value] || "gray"} size="sm">{titleCase(value)}</Badge>;

export function Panel({ title, subtitle, children, right }) {
  return <Paper withBorder radius="lg" p="md" className="admin-panel" mb="md">
    {(title || right) && <Group justify="space-between" align="flex-start" mb="sm" wrap="nowrap"><div>{title && <Text fw={600}>{title}</Text>}{subtitle && <Text size="xs" c="dimmed">{subtitle}</Text>}</div>{right}</Group>}
    {children}
  </Paper>;
}

export function Empty({ title = "Nothing to show", detail }) {
  return <div className="admin-empty"><Text fw={600}>{title}</Text>{detail && <Text size="sm" c="dimmed">{detail}</Text>}</div>;
}

export function DataTable({ columns, rows, rowKey = (row) => row._id, exportName, searchPlaceholder = "Search…", empty, pageSize = 10, toolbar, minWidth = 720, selectable, selected, onSelect }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = needle ? rows.filter((row) => columns.some((column) => String(column.value(row) ?? "").toLowerCase().includes(needle))) : rows;
    if (sort) {
      const column = columns.find((item) => item.key === sort.key);
      if (column) list = [...list].sort((a, b) => { const x = column.value(a), y = column.value(b); const result = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? "")); return sort.dir === "asc" ? result : -result; });
    }
    return list;
  }, [rows, columns, query, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const toggleSort = (key) => setSort((previous) => previous?.key !== key ? { key, dir: "asc" } : previous.dir === "asc" ? { key, dir: "desc" } : null);
  const allVisibleSelected = selectable && visible.length > 0 && visible.every((row) => selected?.has(rowKey(row)));
  return <Paper withBorder radius="lg" p="md" className="admin-panel" mb="md">
    <Group justify="space-between" mb="sm" gap="sm">
      <TextInput value={query} onChange={(event) => { setQuery(event.currentTarget.value); setPage(1); }} placeholder={searchPlaceholder} leftSection={<Search size={15} />} aria-label="Search table" w={{ base: "100%", sm: 280 }} />
      <Group gap="xs">{toolbar}{exportName && <Button variant="default" size="sm" leftSection={<Download size={15} />} disabled={!filtered.length} onClick={() => downloadCsv(exportName, columns, filtered)}>Export CSV</Button>}</Group>
    </Group>
    {!filtered.length ? (empty || <Empty title={query ? "No results match your search" : "Nothing to show yet"} />) : <>
      <Table.ScrollContainer minWidth={minWidth}><Table highlightOnHover verticalSpacing="sm">
        <Table.Thead><Table.Tr>
          {selectable && <Table.Th w={36}><input type="checkbox" aria-label="Select all rows on this page" checked={allVisibleSelected} onChange={(event) => onSelect(visible.map(rowKey), event.currentTarget.checked)} /></Table.Th>}
          {columns.map((column) => <Table.Th key={column.key} style={column.sortable ? { cursor: "pointer", userSelect: "none" } : undefined} onClick={column.sortable ? () => toggleSort(column.key) : undefined} aria-sort={sort?.key === column.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
            <Group gap={4} wrap="nowrap">{column.label}{sort?.key === column.key && (sort.dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</Group>
          </Table.Th>)}
        </Table.Tr></Table.Thead>
        <Table.Tbody>{visible.map((row) => <Table.Tr key={rowKey(row)}>
          {selectable && <Table.Td><input type="checkbox" aria-label="Select row" checked={Boolean(selected?.has(rowKey(row)))} onChange={(event) => onSelect([rowKey(row)], event.currentTarget.checked)} /></Table.Td>}
          {columns.map((column) => <Table.Td key={column.key}>{column.render ? column.render(row) : <Text size="sm">{column.value(row) ?? "—"}</Text>}</Table.Td>)}
        </Table.Tr>)}</Table.Tbody>
      </Table></Table.ScrollContainer>
      <Group justify="space-between" mt="sm"><Text size="xs" c="dimmed">{filtered.length} {filtered.length === 1 ? "row" : "rows"}</Text>{pages > 1 && <Pagination value={current} onChange={setPage} total={pages} size="sm" />}</Group>
    </>}
  </Paper>;
}

export function ModuleBoundary({ data, children }) {
  if (data.loading) return <LoadingState label="Loading data" />;
  if (data.error) return <ErrorAlert title="This data could not load" onRetry={data.refetch} />;
  return children;
}

export function PartialNote({ shown, total, noun = "records" }) {
  if (!total || total <= shown) return null;
  return <Text size="xs" c="dimmed" mb="sm">Showing the latest {shown} of {total} {noun}. Figures below cover this window.</Text>;
}
