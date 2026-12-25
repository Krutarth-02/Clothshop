import { useRef, useState } from "react";
import { Alert, Badge, Button, FileButton, Group, Modal, NumberInput, Select, Stack, Text } from "@mantine/core";
import { AlertTriangle, Boxes, Download, Layers, PackageX, Palette, Upload, Warehouse } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { productOptions } from "../../../components/product/productOptions";
import { useCreateWorkspaceProductMutation, useDeleteWorkspaceProductMutation, useUpdateWorkspaceProductMutation } from "../../../redux/auth/adminApi";
import { dateText, downloadCsv, money, productStock, useWorkspaceData } from "./helpers";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, PartialNote, StatGrid, StatusBadge } from "./ui";

const categoryOf = (product) => (typeof product.category === "object" ? product.category?.name : product.category) || "Uncategorised";
const stockColor = (stock) => (stock <= 0 ? "red" : stock <= 5 ? "orange" : "teal");
const stockBadge = (stock) => <Badge variant="light" color={stockColor(stock)} size="sm">{stock <= 0 ? "Out of stock" : `${stock} in stock`}</Badge>;

const productColumns = [
  { key: "name", label: "Product", value: (p) => p.name, sortable: true, render: (p) => <Text size="sm" fw={600}>{p.name}</Text> },
  { key: "category", label: "Category", value: categoryOf, sortable: true },
  { key: "price", label: "Price", value: (p) => Number(p.price) || 0, sortable: true, render: (p) => money(p.price) },
  { key: "stock", label: "Stock", value: productStock, sortable: true, render: (p) => stockBadge(productStock(p)) },
];

// Inline "set stock" control used by the low-stock, out-of-stock and adjustment pages.
function StockEditor({ product, workspaceId, onDone }) {
  const [value, setValue] = useState(productStock(product));
  const [update, { isLoading }] = useUpdateWorkspaceProductMutation();
  const save = async () => {
    try { await update({ workspaceId, productId: product._id, stock: Number(value) || 0 }).unwrap(); toast.success(`Stock updated for ${product.name}.`); onDone?.(product, productStock(product), Number(value) || 0); }
    catch (error) { toast.error(error?.data?.message || "Could not update stock."); }
  };
  return <Group gap={6} wrap="nowrap"><NumberInput value={value} onChange={setValue} min={0} w={88} size="xs" allowDecimal={false} aria-label={`Stock for ${product.name}`} /><Button size="xs" variant="light" loading={isLoading} disabled={Number(value) === productStock(product)} onClick={save}>Save</Button></Group>;
}

function ProductSets({ workspace, title, subtitle, filter, icon, tone, note, withThreshold }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const [threshold, setThreshold] = useState(5);
  const rows = data.products.filter((product) => filter(productStock(product), withThreshold ? Number(threshold) || 0 : 0));
  const columns = [...productColumns.slice(0, 3), { key: "stock", label: "Stock", value: productStock, sortable: true, render: (p) => stockBadge(productStock(p)) }, { key: "restock", label: "Restock", value: () => "", render: (p) => <StockEditor product={p} workspaceId={workspace._id} /> }];
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Inventory Management" title={title} subtitle={subtitle} actions={withThreshold && <NumberInput label="Low-stock level" value={threshold} onChange={setThreshold} min={1} max={500} w={140} size="xs" allowDecimal={false} />} />
    <StatGrid stats={[{ label: title, value: rows.length, note, tone: tone, icon }, { label: "Total products", value: data.productsTotal ?? data.products.length, note: "In this workspace", tone: "blue", icon: Boxes }]} />
    <PartialNote shown={data.products.length} total={data.productsTotal} noun="products" />
    <DataTable columns={columns} rows={rows} exportName={title.toLowerCase().replaceAll(" ", "-")} searchPlaceholder="Search products" empty={<Empty title="All good here" detail="No products match this list right now." />} />
  </ModuleBoundary>;
}

export const LowStockProducts = ({ workspace }) => <ProductSets workspace={workspace} title="Low Stock Products" subtitle="Products running low. Adjust the level and restock right here." filter={(stock, level) => stock > 0 && stock <= level} icon={AlertTriangle} tone="peach" note="At or below the low-stock level" withThreshold />;
export const OutOfStock = ({ workspace }) => <ProductSets workspace={workspace} title="Out of Stock" subtitle="Products with no units left. Restock them to put them back on sale." filter={(stock) => stock <= 0} icon={PackageX} tone="rose" note="Zero units available" />;

export function StockAdjustments({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const [log, setLog] = useState([]);
  const onDone = (product, from, to) => setLog((previous) => [{ id: `${product._id}-${previous.length}`, name: product.name, from, to, at: new Date().toISOString() }, ...previous].slice(0, 30));
  const columns = [...productColumns.slice(0, 2), { key: "stock", label: "Current stock", value: productStock, sortable: true, render: (p) => stockBadge(productStock(p)) }, { key: "set", label: "Set stock to", value: () => "", render: (p) => <StockEditor key={`${p._id}-${productStock(p)}`} product={p} workspaceId={workspace._id} onDone={onDone} /> }];
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Inventory Management" title="Stock Adjustments" subtitle="Correct stock counts after a recount, damage or delivery." />
    <PartialNote shown={data.products.length} total={data.productsTotal} noun="products" />
    <DataTable columns={columns} rows={data.products} searchPlaceholder="Search products" />
    <Panel title="Adjustments this session" subtitle="Cleared when you leave this page.">
      {log.length ? <DataTable pageSize={5} exportName="stock-adjustments" rowKey={(r) => r.id} searchPlaceholder="Search adjustments" columns={[{ key: "name", label: "Product", value: (r) => r.name }, { key: "from", label: "From", value: (r) => r.from }, { key: "to", label: "To", value: (r) => r.to }, { key: "at", label: "When", value: (r) => new Date(r.at).toLocaleTimeString() }]} rows={log} /> : <Empty title="No adjustments yet" detail="Change a stock number above and press Save." />}
    </Panel>
  </ModuleBoundary>;
}

export function StockHistory({ workspace }) {
  const data = useWorkspaceData(workspace, ["orders"]);
  // Stock moves caused by customer orders: sales take units out, cancelled orders put them back.
  const rows = data.orders.flatMap((order) => (order.items || []).map((item, index) => ({ _id: `${order._id}-${index}`, date: order.createdAt, order: order.orderNumber, product: item.productName, qty: Number(item.quantity) || 0, status: order.orderStatus, change: order.orderStatus === "cancelled" ? "Returned to stock" : "Sold" })));
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Inventory Management" title="Stock History" subtitle="Stock movements caused by customer orders. Manual edits are listed on the Stock Adjustments page." />
    <PartialNote shown={data.orders.length} total={data.ordersTotal} noun="orders" />
    <DataTable exportName="stock-history" searchPlaceholder="Search product or order" rows={rows} columns={[
      { key: "date", label: "Date", value: (r) => r.date, sortable: true, render: (r) => dateText(r.date) },
      { key: "order", label: "Order", value: (r) => r.order },
      { key: "product", label: "Product", value: (r) => r.product, sortable: true },
      { key: "change", label: "Movement", value: (r) => r.change, render: (r) => <Badge variant="light" color={r.change === "Sold" ? "violet" : "teal"} size="sm">{r.change}</Badge> },
      { key: "qty", label: "Units", value: (r) => (r.change === "Sold" ? -r.qty : r.qty), sortable: true, render: (r) => <Text size="sm" fw={600} c={r.change === "Sold" ? "red" : "teal"}>{r.change === "Sold" ? "−" : "+"}{r.qty}</Text> },
      { key: "status", label: "Order status", value: (r) => r.status, render: (r) => <StatusBadge value={r.status} /> },
    ]} />
  </ModuleBoundary>;
}

export function ProductAttributes({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const build = (field) => { const map = new Map(); for (const product of data.products) for (const option of productOptions(product[field])) { const entry = map.get(option.toLowerCase()) || { _id: option.toLowerCase(), name: option, count: 0 }; entry.count += 1; map.set(option.toLowerCase(), entry); } return [...map.values()]; };
  const colours = build("color"); const sizes = build("size");
  const columns = (label) => [{ key: "name", label, value: (r) => r.name, sortable: true }, { key: "count", label: "Products using it", value: (r) => r.count, sortable: true }];
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Product Management" title="Product Attributes" subtitle="Colours and sizes in use across your catalogue." actions={<Button component={Link} to="/admin/products" variant="light">Edit products</Button>} />
    <StatGrid stats={[{ label: "Colours", value: colours.length, note: "Distinct colours", tone: "rose", icon: Palette }, { label: "Sizes", value: sizes.length, note: "Distinct sizes", tone: "blue", icon: Layers }]} />
    <DataTable columns={columns("Colour")} rows={colours} exportName="product-colours" searchPlaceholder="Search colours" minWidth={360} />
    <DataTable columns={columns("Size")} rows={sizes} exportName="product-sizes" searchPlaceholder="Search sizes" minWidth={360} />
  </ModuleBoundary>;
}

export function ProductVariants({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const rows = data.products.map((product) => { const colours = productOptions(product.color); const sizes = productOptions(product.size); return { ...product, colours, sizes, variants: Math.max(1, colours.length) * Math.max(1, sizes.length) }; });
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Product Management" title="Product Variants" subtitle="Every colour and size combination customers can choose." />
    <StatGrid stats={[{ label: "Products", value: rows.length, tone: "blue", icon: Boxes }, { label: "Total variants", value: rows.reduce((sum, row) => sum + row.variants, 0), note: "Colour × size combinations", tone: "sage", icon: Layers }]} />
    <DataTable exportName="product-variants" searchPlaceholder="Search products" rows={rows} columns={[
      { key: "name", label: "Product", value: (r) => r.name, sortable: true, render: (r) => <Text size="sm" fw={600}>{r.name}</Text> },
      { key: "colours", label: "Colours", value: (r) => r.colours.join(", ") || "—" },
      { key: "sizes", label: "Sizes", value: (r) => r.sizes.join(", ") || "—" },
      { key: "variants", label: "Variants", value: (r) => r.variants, sortable: true },
      { key: "stock", label: "Stock", value: productStock, sortable: true, render: (r) => stockBadge(productStock(r)) },
    ]} />
  </ModuleBoundary>;
}

export function ProductCollections({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const groups = new Map();
  for (const product of data.products) { const name = categoryOf(product); const group = groups.get(name) || { _id: name, name, count: 0, active: 0, stock: 0, value: 0 }; group.count += 1; group.active += product.isActive === false ? 0 : 1; group.stock += productStock(product); group.value += (Number(product.price) || 0) * productStock(product); groups.set(name, group); }
  const rows = [...groups.values()];
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Product Management" title="Product Collections" subtitle="Your catalogue grouped by category." actions={<Button component={Link} to="/admin/categories" variant="light">Manage categories</Button>} />
    <DataTable exportName="product-collections" searchPlaceholder="Search collections" rows={rows} columns={[
      { key: "name", label: "Collection", value: (r) => r.name, sortable: true, render: (r) => <Text size="sm" fw={600}>{r.name}</Text> },
      { key: "count", label: "Products", value: (r) => r.count, sortable: true },
      { key: "active", label: "Active", value: (r) => r.active, sortable: true },
      { key: "stock", label: "Units in stock", value: (r) => r.stock, sortable: true },
      { key: "value", label: "Stock value", value: (r) => r.value, sortable: true, render: (r) => money(r.value) },
      { key: "view", label: "", value: () => "", render: (r) => <Button component={Link} to={`/admin/products?category=${encodeURIComponent(r.name)}`} size="xs" variant="subtle">View</Button> },
    ]} />
  </ModuleBoundary>;
}

export function InventoryReports({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const units = data.products.reduce((sum, product) => sum + productStock(product), 0);
  const value = data.products.reduce((sum, product) => sum + productStock(product) * (Number(product.price) || 0), 0);
  const low = data.products.filter((p) => productStock(p) > 0 && productStock(p) <= 5).length;
  const out = data.products.filter((p) => productStock(p) <= 0).length;
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Analytics & Reports" title="Inventory Reports" subtitle="Stock levels and stock value across the catalogue." />
    <PartialNote shown={data.products.length} total={data.productsTotal} noun="products" />
    <StatGrid stats={[{ label: "Units in stock", value: units.toLocaleString(), tone: "blue", icon: Warehouse }, { label: "Stock value", value: money(value), note: "Price × units", tone: "sage", icon: Boxes }, { label: "Low stock", value: low, note: "5 units or fewer", tone: "peach", icon: AlertTriangle }, { label: "Out of stock", value: out, tone: "rose", icon: PackageX }]} />
    <DataTable exportName="inventory-report" searchPlaceholder="Search products" rows={data.products} columns={[...productColumns, { key: "value", label: "Stock value", value: (p) => productStock(p) * (Number(p.price) || 0), sortable: true, render: (p) => money(productStock(p) * (Number(p.price) || 0)) }]} />
  </ModuleBoundary>;
}

export function BulkProductActions({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const [selected, setSelected] = useState(new Set());
  const [stock, setStock] = useState(10);
  const [percent, setPercent] = useState(10);
  const [category, setCategory] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [update] = useUpdateWorkspaceProductMutation();
  const [remove] = useDeleteWorkspaceProductMutation();
  const categories = [...new Set(data.products.map(categoryOf))];
  const chosen = data.products.filter((product) => selected.has(product._id));
  const select = (ids, on) => setSelected((previous) => { const next = new Set(previous); ids.forEach((id) => (on ? next.add(id) : next.delete(id))); return next; });
  const run = async (label, task) => {
    if (!chosen.length) return;
    setBusy(true); let ok = 0; const failed = [];
    for (const product of chosen) { try { await task(product); ok += 1; } catch (error) { failed.push(`${product.name}: ${error?.data?.message || "failed"}`); } }
    setBusy(false); setSelected(new Set()); setConfirm(false);
    if (ok) toast.success(`${label}: ${ok} product${ok === 1 ? "" : "s"} updated.`);
    if (failed.length) toast.error(`${failed.length} failed. ${failed[0]}`);
  };
  const base = { workspaceId: workspace._id };
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Product Management" title="Bulk Product Actions" subtitle="Select products, then update them all at once." />
    <Panel title={`${selected.size} selected`} subtitle="Each action applies to every selected product.">
      <Group align="flex-end" gap="lg" wrap="wrap">
        <Group align="flex-end" gap={6}><NumberInput label="Set stock to" value={stock} onChange={setStock} min={0} w={110} allowDecimal={false} /><Button variant="light" disabled={!selected.size || busy} loading={busy} onClick={() => run("Stock set", (p) => update({ ...base, productId: p._id, stock: Number(stock) || 0 }).unwrap())}>Apply</Button></Group>
        <Group align="flex-end" gap={6}><NumberInput label="Change price by %" value={percent} onChange={setPercent} min={-90} max={500} w={140} allowDecimal={false} /><Button variant="light" disabled={!selected.size || busy} onClick={() => run("Price changed", (p) => update({ ...base, productId: p._id, price: Math.max(1, Math.round((Number(p.price) || 0) * (1 + (Number(percent) || 0) / 100) * 100) / 100) }).unwrap())}>Apply</Button></Group>
        <Group align="flex-end" gap={6}><Select label="Move to category" data={categories} value={category} onChange={setCategory} placeholder="Choose" w={170} searchable /><Button variant="light" disabled={!selected.size || !category || busy} onClick={() => run("Category changed", (p) => update({ ...base, productId: p._id, category }).unwrap())}>Apply</Button></Group>
        <Button color="red" variant="light" disabled={!selected.size || busy} onClick={() => setConfirm(true)}>Deactivate selected</Button>
      </Group>
    </Panel>
    <PartialNote shown={data.products.length} total={data.productsTotal} noun="products" />
    <DataTable columns={productColumns} rows={data.products} searchPlaceholder="Search products" selectable selected={selected} onSelect={select} minWidth={640} />
    <Modal opened={confirm} onClose={() => setConfirm(false)} title="Deactivate products?" centered radius="lg">
      <Stack><Text size="sm">{chosen.length} product{chosen.length === 1 ? "" : "s"} will be hidden from the store. Only a platform super admin can reactivate them.</Text>
        <Group justify="flex-end"><Button variant="default" onClick={() => setConfirm(false)}>Cancel</Button><Button color="red" loading={busy} onClick={() => run("Deactivated", (p) => remove({ ...base, productId: p._id }).unwrap())}>Deactivate</Button></Group></Stack>
    </Modal>
  </ModuleBoundary>;
}

// ---- CSV import / export ----
const parseCsv = (text) => {
  const rows = []; let row = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) { if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = false; else cell += char; }
    else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") { if (char === "\r" && text[i + 1] === "\n") i += 1; row.push(cell); cell = ""; if (row.some((value) => value.trim())) rows.push(row); row = []; }
    else cell += char;
  }
  row.push(cell); if (row.some((value) => value.trim())) rows.push(row);
  return rows;
};
const templateColumns = [["name", "Name"], ["description", "Description"], ["price", "Price"], ["stock", "Stock"], ["category", "Category"], ["image", "Image URL"], ["color", "Colours (separate with |)"], ["size", "Sizes (separate with |)"]];

export function ProductImportExport({ workspace }) {
  const data = useWorkspaceData(workspace, ["products"]);
  const [rows, setRows] = useState([]);
  const [progress, setProgress] = useState(null);
  const [create] = useCreateWorkspaceProductMutation();
  const resetRef = useRef(null);
  const exportColumns = [{ key: "name", label: "Name", value: (p) => p.name }, { key: "description", label: "Description", value: (p) => p.description }, { key: "price", label: "Price", value: (p) => p.price }, { key: "stock", label: "Stock", value: productStock }, { key: "category", label: "Category", value: categoryOf }, { key: "image", label: "Image URL", value: (p) => p.image || p.images?.[0] || "" }, { key: "color", label: "Colours (separate with |)", value: (p) => productOptions(p.color).join("|") }, { key: "size", label: "Sizes (separate with |)", value: (p) => productOptions(p.size).join("|") }];
  const onFile = async (file) => {
    if (!file) return;
    const table = parseCsv(await file.text());
    const [head = [], ...body] = table;
    const index = Object.fromEntries(templateColumns.map(([key, label]) => [key, head.findIndex((name) => name.trim().toLowerCase() === label.toLowerCase() || name.trim().toLowerCase() === key)]));
    const missing = ["name", "description", "price", "stock", "category"].filter((key) => index[key] < 0);
    if (missing.length) { toast.error(`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`); return; }
    const pick = (line, key) => (index[key] >= 0 ? String(line[index[key]] ?? "").trim() : "");
    setRows(body.slice(0, 200).map((line, number) => {
      const price = Number(pick(line, "price")); const stock = Number(pick(line, "stock"));
      const error = !pick(line, "name") ? "Name is required" : !pick(line, "description") ? "Description is required" : !(price >= 0) || pick(line, "price") === "" ? "Price must be a number" : !Number.isInteger(stock) || stock < 0 ? "Stock must be a whole number" : !pick(line, "category") ? "Category is required" : "";
      const split = (value) => value.split("|").map((part) => part.trim()).filter(Boolean);
      return { _id: String(number), line: number + 2, error, body: { name: pick(line, "name"), description: pick(line, "description"), price, stock, category: pick(line, "category"), ...(pick(line, "image") ? { image: pick(line, "image") } : {}), color: split(pick(line, "color")), size: split(pick(line, "size")) } };
    }));
    setProgress(null);
  };
  const valid = rows.filter((row) => !row.error);
  const run = async () => {
    let ok = 0; const failed = [];
    setProgress({ done: 0, total: valid.length });
    for (const row of valid) { try { await create({ workspaceId: workspace._id, ...row.body }).unwrap(); ok += 1; } catch (error) { failed.push(`Row ${row.line}: ${error?.data?.message || "failed"}`); } setProgress({ done: ok + failed.length, total: valid.length }); }
    if (ok) toast.success(`${ok} product${ok === 1 ? "" : "s"} imported.`); if (failed.length) toast.error(failed[0]);
    setRows([]); resetRef.current?.();
  };
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Product Management" title="Product Import / Export" subtitle="Move your catalogue in and out with a spreadsheet (CSV)." />
    <Panel title="Export" subtitle={`${data.products.length} products in this file.`} right={<Button leftSection={<Download size={15} />} disabled={!data.products.length} onClick={() => downloadCsv("products", exportColumns, data.products)}>Export products</Button>}>
      <Text size="sm" c="dimmed">Downloads name, description, price, stock, category, image, colours and sizes.</Text>
    </Panel>
    <Panel title="Import" subtitle="Create new products from a CSV file. Existing products are never changed." right={<Group gap="xs"><Button variant="default" onClick={() => downloadCsv("product-import-template", templateColumns.map(([key, label]) => ({ key, label, value: () => "" })), [])}>Download template</Button><FileButton onChange={onFile} accept=".csv,text/csv" resetRef={resetRef}>{(props) => <Button leftSection={<Upload size={15} />} {...props}>Choose CSV</Button>}</FileButton></Group>}>
      {!rows.length ? <Empty title="No file chosen" detail="Required columns: Name, Description, Price, Stock, Category." /> : <Stack gap="sm">
        <Alert color={valid.length === rows.length ? "teal" : "yellow"} variant="light">{valid.length} of {rows.length} rows are ready to import{rows.length > valid.length ? ". Rows with errors are skipped." : "."}</Alert>
        <DataTable pageSize={5} rows={rows} searchPlaceholder="Search rows" columns={[{ key: "line", label: "Row", value: (r) => r.line }, { key: "name", label: "Name", value: (r) => r.body.name }, { key: "price", label: "Price", value: (r) => r.body.price }, { key: "stock", label: "Stock", value: (r) => r.body.stock }, { key: "category", label: "Category", value: (r) => r.body.category }, { key: "state", label: "Status", value: (r) => r.error || "Ready", render: (r) => <Badge color={r.error ? "red" : "teal"} variant="light" size="sm">{r.error || "Ready"}</Badge> }]} />
        <Group justify="flex-end"><Button variant="default" onClick={() => { setRows([]); resetRef.current?.(); }}>Clear</Button><Button disabled={!valid.length || Boolean(progress)} loading={Boolean(progress)} onClick={run}>{progress ? `Importing ${progress.done}/${progress.total}` : `Import ${valid.length} product${valid.length === 1 ? "" : "s"}`}</Button></Group>
      </Stack>}
    </Panel>
  </ModuleBoundary>;
}

