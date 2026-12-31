import { createElement, useMemo, useState } from "react";
import { Menu } from "@mantine/core";
import { Boxes, CheckCircle2, MoreHorizontal, Package, Pencil, Plus, Search, Tags, Trash2, XCircle } from "lucide-react";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";
import productsViewStyles from "./productsViewStyles";

const compact = (n) => Number(n || 0).toLocaleString("en-IN");
const imageUrl = (value) => (!value ? "" : /^(https?:|data:|blob:)/i.test(value) ? value : `${apiBaseUrl.replace(/\/api\/?$/, "")}${value.startsWith("/") ? "" : "/"}${value}`);
const TABS = [["all", "All Categories"], ["active", "Active"], ["inactive", "Inactive"]];

// Same look as the Products page (shares its pv-* styles): stat cards, status tabs, search and a compact table.
export default function CategoriesView({ categories, onAdd, onEdit, onRemove, onSelect }) {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  const totals = useMemo(() => ({
    all: categories.length,
    active: categories.filter((c) => c.isActive).length,
    inactive: categories.filter((c) => !c.isActive).length,
    products: categories.reduce((sum, c) => sum + (Number(c.productCount) || 0), 0),
  }), [categories]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return categories.filter((c) => (tab === "all" || (tab === "active" ? c.isActive : !c.isActive)) && (!term || `${c.name} ${c.slug || ""}`.toLowerCase().includes(term)));
  }, [categories, tab, query]);

  const stats = [
    { label: "Total Categories", value: compact(totals.all), icon: Tags, tone: "t1", note: `${totals.inactive} inactive` },
    { label: "Active Categories", value: compact(totals.active), icon: CheckCircle2, tone: "t2", note: "Visible in your store" },
    { label: "Inactive Categories", value: compact(totals.inactive), icon: XCircle, tone: "t3", note: "Hidden from customers" },
    { label: "Products Categorised", value: compact(totals.products), icon: Boxes, tone: "t4", note: "Across all categories" },
  ];

  return <div className="pv">
    <style>{productsViewStyles}</style>
    <div className="pv-head">
      <div><h1 className="pv-title">Product Categories</h1><p className="pv-sub">Create and manage the categories your products belong to. Categories with products cannot be deleted.</p></div>
      <div className="pv-actions"><button type="button" className="pv-btn primary" onClick={onAdd}><Plus size={16} />Add Category</button></div>
    </div>

    <div className="pv-stats">{stats.map(({ label, value, icon, tone, note }) => <div key={label} className="pv-stat">
      <span className={`pv-stat-icon ${tone}`}>{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>
      <div><div className="pv-stat-label">{label}</div><div className="pv-stat-value">{value}</div><span className="pv-stat-note">{note}</span></div>
    </div>)}</div>

    <div className="pv-toolbar">
      <div className="pv-tabs">{TABS.map(([key, label]) => <button key={key} type="button" className={`pv-tab${tab === key ? " active" : ""}`} onClick={() => setTab(key)}>{label} ({totals[key]})</button>)}</div>
      <div className="pv-tools"><label className="pv-search"><Search size={15} /><input placeholder="Search categories" value={query} onChange={(event) => setQuery(event.currentTarget.value)} aria-label="Search categories" /></label></div>
    </div>

    <div className="pv-card">
      {!rows.length ? <div className="pv-empty">{categories.length ? "No categories match this search." : "No categories yet. Create your first category, then assign products to it."}</div>
        : <div style={{ overflowX: "auto" }}><table className="pv-table">
          <thead><tr><th>Category</th><th>Slug</th><th>Products</th><th>Units in stock</th><th>Status</th><th style={{ width: 150 }}>Action</th></tr></thead>
          <tbody>{rows.map((category) => <tr key={category._id || category.slug}>
            <td><div className="pv-product"><span className="kk-thumb">{category.image ? <img src={imageUrl(category.image)} alt="" loading="lazy" /> : <Tags size={18} />}</span>
              <div><div className="pv-product-name">{category.name}</div>{category.description && <div className="pv-product-cat" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }}>{category.description}</div>}</div></div></td>
            <td style={{ color: "var(--pv-muted)" }}>{category.slug || "—"}</td>
            <td>{compact(category.productCount)}</td>
            <td>{compact(category.stock)} pcs</td>
            <td><span className={`pv-badge ${category.isActive ? "in" : "out"}`}>{category.isActive ? "Active" : "Inactive"}</span></td>
            <td><div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button type="button" className="pv-btn" style={{ height: 32, padding: "0 10px", fontSize: 12 }} onClick={() => onSelect(category.name)}><Package size={14} />Products</button>
              {category._id ? <Menu position="bottom-end" shadow="md" width={170} withinPortal>
                <Menu.Target><button type="button" className="pv-menu-btn" aria-label={`Actions for ${category.name}`}><MoreHorizontal size={18} /></button></Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item leftSection={<Pencil size={15} />} onClick={() => onEdit(category)}>Edit category</Menu.Item>
                  <Menu.Item color="red" leftSection={<Trash2 size={15} />} onClick={() => onRemove(category)}>Delete</Menu.Item>
                </Menu.Dropdown>
              </Menu> : <span style={{ width: 30 }} />}
            </div></td>
          </tr>)}</tbody></table></div>}
      <div className="pv-foot"><span>Showing {rows.length} of {categories.length} categories</span></div>
    </div>
  </div>;
}
