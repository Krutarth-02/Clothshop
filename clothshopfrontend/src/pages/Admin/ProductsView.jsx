import { createElement, useMemo, useState } from "react";
import { Menu, Pagination, Switch } from "@mantine/core";
import { ArrowUpDown, Boxes, CircleDollarSign, Download, Filter, LayoutGrid, MoreHorizontal, Package, Pencil, Plus, Search, ShoppingBag, SlidersHorizontal, Star, Table2, TrendingUp, Trash2 } from "lucide-react";
import { formatPrice } from "../../components/product/productOptions";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";
import { useGetWorkspaceOrdersQuery, useGetWorkspaceReviewsQuery } from "../../redux/auth/adminApi";
import { downloadCsv } from "./modules/helpers";
import productsViewStyles from "./productsViewStyles";

const LOW_STOCK = 10;
const TABS = [["all", "All Products"], ["in", "In Stock"], ["out", "Out of Stock"], ["low", "Low Stock"]];
const SORTS = [["newest", "Newest first"], ["name", "Name (A–Z)"], ["priceLow", "Price: low to high"], ["priceHigh", "Price: high to low"], ["sales", "Best selling"], ["stockLow", "Stock: low to high"]];
const COLUMNS = [["price", "Price"], ["sales", "Sales"], ["revenue", "Revenue"], ["stock", "Stock"], ["status", "Status"], ["rating", "Rating"]];

const imageUrl = (product) => {
  const value = product.image || product.images?.[0] || product.colorImages?.[0]?.images?.[0] || "";
  if (!value) return "";
  return /^(https?:|data:|blob:)/i.test(value) ? value : `${apiBaseUrl.replace(/\/api\/?$/, "")}${value.startsWith("/") ? "" : "/"}${value}`;
};
const categoryName = (product) => (typeof product.category === "object" ? product.category?.name : product.category) || "—";
const stockState = (product) => { const stock = Number(product.stock) || 0; return stock <= 0 ? "out" : stock <= LOW_STOCK ? "low" : "in"; };
const STATE_LABEL = { in: "In Stock", low: "Low Stock", out: "Out of Stock" };
const idOf = (value) => String(value?._id || value || "");
const monthsSince = (time) => Math.max(1, (Date.now() - time) / (30 * 24 * 3600 * 1000));
const compact = (n) => Number(n || 0).toLocaleString("en-IN");

function Thumb({ product, size = 42 }) {
  const url = imageUrl(product);
  return <span className="kk-thumb" style={{ width: size, height: size }}>{url ? <img src={url} alt="" loading="lazy" /> : <Package size={16} />}</span>;
}

function RowMenu({ product, onEdit, onRemove }) {
  return <Menu position="bottom-end" shadow="md" width={170} withinPortal>
    <Menu.Target><button type="button" className="pv-menu-btn" aria-label={`Actions for ${product.name}`}><MoreHorizontal size={18} /></button></Menu.Target>
    <Menu.Dropdown>
      <Menu.Item leftSection={<Pencil size={15} />} onClick={() => onEdit(product)}>Edit product</Menu.Item>
      <Menu.Item color="red" leftSection={<Trash2 size={15} />} onClick={() => onRemove(product)}>Deactivate</Menu.Item>
    </Menu.Dropdown>
  </Menu>;
}

export default function ProductsView({ workspaceId, products, totalProducts, search, onSearch, page, totalPages, onPage, categoryFilter, onCategory, categories, onAdd, onEdit, onRemove, onRemoveMany }) {
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("table");
  const [showStats, setShowStats] = useState(true);
  const [hidden, setHidden] = useState([]);
  const [selected, setSelected] = useState([]);

  // Sales, revenue and ratings are worked out from the store's latest 100 orders and its reviews.
  const ordersQuery = useGetWorkspaceOrdersQuery({ workspaceId, page: 1, limit: 100 }, { skip: !workspaceId });
  const reviewsQuery = useGetWorkspaceReviewsQuery(workspaceId, { skip: !workspaceId });
  const orders = ordersQuery.currentData?.data;
  const reviews = reviewsQuery.currentData?.data;

  const { salesById, ratingById, soldTotal, revenueTotal, monthlyAverage, avgRating } = useMemo(() => {
    const sales = new Map(); let sold = 0; let revenue = 0; let first = Infinity;
    for (const order of orders || []) {
      if (order.orderStatus === "cancelled") continue;
      first = Math.min(first, new Date(order.createdAt).getTime() || Infinity);
      for (const item of order.items || []) {
        const qty = Number(item.quantity) || 0; const money = Number(item.subtotal) || (Number(item.price) || 0) * qty;
        const row = sales.get(idOf(item.product)) || { qty: 0, revenue: 0 };
        row.qty += qty; row.revenue += money; sales.set(idOf(item.product), row); sold += qty; revenue += money;
      }
    }
    const ratings = new Map(); let ratingSum = 0; let ratingCount = 0;
    for (const review of reviews || []) {
      const value = Number(review.rating); if (!value) continue;
      const row = ratings.get(idOf(review.product)) || { sum: 0, count: 0 };
      row.sum += value; row.count += 1; ratings.set(idOf(review.product), row); ratingSum += value; ratingCount += 1;
    }
    const months = Number.isFinite(first) ? monthsSince(first) : 1;
    return { salesById: sales, ratingById: ratings, soldTotal: sold, revenueTotal: revenue, monthlyAverage: Math.round(sold / months), avgRating: ratingCount ? (ratingSum / ratingCount).toFixed(1) : "—" };
  }, [orders, reviews]);

  const decorated = useMemo(() => products.map((product) => {
    const sale = salesById.get(idOf(product)) || { qty: 0, revenue: 0 };
    const rating = ratingById.get(idOf(product));
    return { product, state: stockState(product), qty: sale.qty, revenue: sale.revenue, rating: rating ? rating.sum / rating.count : null };
  }), [products, salesById, ratingById]);

  const counts = useMemo(() => ({ all: totalProducts ?? decorated.length, in: decorated.filter((r) => r.state === "in").length, out: decorated.filter((r) => r.state === "out").length, low: decorated.filter((r) => r.state === "low").length }), [decorated, totalProducts]);

  const rows = useMemo(() => {
    const list = decorated.filter((row) => tab === "all" || (tab === "in" ? row.state !== "out" : row.state === tab));
    const by = { name: (a, b) => a.product.name.localeCompare(b.product.name), priceLow: (a, b) => a.product.price - b.product.price, priceHigh: (a, b) => b.product.price - a.product.price, sales: (a, b) => b.qty - a.qty, stockLow: (a, b) => (a.product.stock || 0) - (b.product.stock || 0) }[sort];
    return by ? [...list].sort(by) : list;
  }, [decorated, tab, sort]);

  const visible = (key) => !hidden.includes(key);
  const rowIds = rows.map((row) => row.product._id);
  const allSelected = rowIds.length > 0 && rowIds.every((id) => selected.includes(id));
  const toggle = (id) => setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  const chosen = selected.filter((id) => rowIds.includes(id));

  const exportCsv = () => downloadCsv("products", [
    { label: "Product", value: (r) => r.product.name }, { label: "Category", value: (r) => categoryName(r.product) }, { label: "Price", value: (r) => r.product.price },
    { label: "Units sold", value: (r) => r.qty }, { label: "Revenue", value: (r) => r.revenue }, { label: "Stock", value: (r) => r.product.stock ?? 0 },
    { label: "Status", value: (r) => STATE_LABEL[r.state] }, { label: "Rating", value: (r) => (r.rating ? r.rating.toFixed(1) : "") },
  ], rows);

  const stats = [
    { label: "Total Products", value: compact(totalProducts ?? products.length), icon: Boxes, tone: "t1", note: `${counts.out} out of stock` },
    { label: "Product Revenue", value: formatPrice(revenueTotal), icon: CircleDollarSign, tone: "t2", note: "Latest 100 orders" },
    { label: "Products Sold", value: compact(soldTotal), icon: ShoppingBag, tone: "t3", note: "Latest 100 orders" },
    { label: "Avg. Monthly Sales", value: compact(monthlyAverage), icon: TrendingUp, tone: "t4", note: `Avg. rating ${avgRating}` },
  ];

  const statusBadge = (state) => <span className={`pv-badge ${state}`}>{STATE_LABEL[state]}</span>;
  const ratingCell = (rating) => (rating ? <span className="pv-rating"><Star size={14} />{rating.toFixed(1)}</span> : <span style={{ color: "var(--pv-muted)" }}>—</span>);

  return <div className="pv">
    <style>{productsViewStyles}</style>
    <div className="pv-head">
      <div><h1 className="pv-title">Product</h1><p className="pv-sub">Manage your products, track inventory, and grow your store</p></div>
      <div className="pv-actions">
        <Menu position="bottom-end" shadow="md" closeOnItemClick={false} withinPortal>
          <Menu.Target><button type="button" className="pv-btn"><SlidersHorizontal size={16} />Customize View</button></Menu.Target>
          <Menu.Dropdown><Menu.Label>Show columns</Menu.Label>
            {COLUMNS.map(([key, label]) => <Menu.Item key={key} onClick={() => setHidden((current) => (current.includes(key) ? current.filter((x) => x !== key) : [...current, key]))} rightSection={visible(key) ? "✓" : ""}>{label}</Menu.Item>)}
          </Menu.Dropdown>
        </Menu>
        <button type="button" className="pv-btn" onClick={exportCsv} disabled={!rows.length}><Download size={16} />Export</button>
        <button type="button" className="pv-btn primary" onClick={onAdd}><Plus size={16} />Add New Product</button>
      </div>
    </div>

    {showStats && <div className="pv-stats">{stats.map(({ label, value, icon, tone, note }) => <div key={label} className="pv-stat">
      <span className={`pv-stat-icon ${tone}`}>{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>
      <div><div className="pv-stat-label">{label}</div><div className="pv-stat-value">{value}</div><span className="pv-stat-note">{note}</span></div>
    </div>)}</div>}

    <div className="pv-toolbar">
      <div className="pv-tabs">{TABS.map(([key, label]) => <button key={key} type="button" className={`pv-tab${tab === key ? " active" : ""}`} onClick={() => { setTab(key); setSelected([]); }}>{label} ({counts[key]})</button>)}</div>
      <div className="pv-tools">
        <label className="pv-search"><Search size={15} /><input placeholder="Search products" value={search} onChange={(event) => onSearch(event.currentTarget.value)} aria-label="Search products" /></label>
        <Menu position="bottom-end" shadow="md" withinPortal>
          <Menu.Target><button type="button" className="pv-btn">{view === "table" ? <Table2 size={16} /> : <LayoutGrid size={16} />}{view === "table" ? "Table View" : "Grid View"}</button></Menu.Target>
          <Menu.Dropdown><Menu.Item leftSection={<Table2 size={15} />} onClick={() => setView("table")}>Table View</Menu.Item><Menu.Item leftSection={<LayoutGrid size={15} />} onClick={() => setView("grid")}>Grid View</Menu.Item></Menu.Dropdown>
        </Menu>
        <Menu position="bottom-end" shadow="md" withinPortal>
          <Menu.Target><button type="button" className="pv-btn"><Filter size={16} />{categoryFilter || "Filter"}</button></Menu.Target>
          <Menu.Dropdown><Menu.Label>Category</Menu.Label>
            <Menu.Item onClick={() => onCategory("")} rightSection={!categoryFilter ? "✓" : ""}>All categories</Menu.Item>
            {categories.map((name) => <Menu.Item key={name} onClick={() => onCategory(name)} rightSection={categoryFilter.toLowerCase() === name.toLowerCase() ? "✓" : ""}>{name}</Menu.Item>)}
          </Menu.Dropdown>
        </Menu>
        <Menu position="bottom-end" shadow="md" withinPortal>
          <Menu.Target><button type="button" className="pv-btn"><ArrowUpDown size={16} />Sort</button></Menu.Target>
          <Menu.Dropdown>{SORTS.map(([key, label]) => <Menu.Item key={key} onClick={() => setSort(key)} rightSection={sort === key ? "✓" : ""}>{label}</Menu.Item>)}</Menu.Dropdown>
        </Menu>
        <span className="pv-switch">Show Statistics<Switch checked={showStats} onChange={(event) => setShowStats(event.currentTarget.checked)} aria-label="Show statistics" /></span>
      </div>
    </div>

    <div className="pv-card">
      {chosen.length > 0 && <div className="pv-bulk">{chosen.length} selected
        <button type="button" className="pv-btn" onClick={() => { onRemoveMany(rows.filter((r) => chosen.includes(r.product._id)).map((r) => r.product)); setSelected([]); }}><Trash2 size={15} />Deactivate selected</button>
        <button type="button" className="pv-btn" onClick={() => setSelected([])}>Clear</button></div>}

      {!rows.length ? <div className="pv-empty">{search || categoryFilter || tab !== "all" ? "No products match these filters." : "No products yet. Add your first product to get started."}</div>
        : view === "table" ? <div style={{ overflowX: "auto" }}><table className="pv-table">
          <thead><tr>
            <th style={{ width: 44 }}><input type="checkbox" className="pv-check" aria-label="Select all products" checked={allSelected} onChange={() => setSelected(allSelected ? [] : rowIds)} /></th>
            <th>Product</th>{visible("price") && <th>Price</th>}{visible("sales") && <th>Sales</th>}{visible("revenue") && <th>Revenue</th>}{visible("stock") && <th>Stock</th>}{visible("status") && <th>Status</th>}{visible("rating") && <th>Rating</th>}<th style={{ width: 60 }}>Action</th>
          </tr></thead>
          <tbody>{rows.map(({ product, state, qty, revenue, rating }) => <tr key={product._id} className={`${state === "out" ? "is-out" : ""} ${selected.includes(product._id) ? "is-selected" : ""}`}>
            <td><input type="checkbox" className="pv-check" aria-label={`Select ${product.name}`} checked={selected.includes(product._id)} onChange={() => toggle(product._id)} /></td>
            <td><div className="pv-product"><Thumb product={product} /><div><div className="pv-product-name">{product.name}</div><div className="pv-product-cat">{categoryName(product)}</div></div></div></td>
            {visible("price") && <td>{formatPrice(product.price)}</td>}{visible("sales") && <td>{compact(qty)} pcs</td>}{visible("revenue") && <td>{formatPrice(revenue)}</td>}
            {visible("stock") && <td>{compact(product.stock ?? 0)} pcs</td>}{visible("status") && <td>{statusBadge(state)}</td>}{visible("rating") && <td>{ratingCell(rating)}</td>}
            <td><RowMenu product={product} onEdit={onEdit} onRemove={onRemove} /></td>
          </tr>)}</tbody></table></div>
        : <div className="pv-grid">{rows.map(({ product, state, qty, rating }) => <div key={product._id} className={`pv-tile${state === "out" ? " is-out" : ""}`}>
          <RowMenu product={product} onEdit={onEdit} onRemove={onRemove} />
          <div className="pv-tile-img">{imageUrl(product) ? <img src={imageUrl(product)} alt="" loading="lazy" /> : <Package size={28} />}</div>
          <div><div className="pv-tile-name">{product.name}</div><div className="pv-product-cat">{categoryName(product)}</div></div>
          <div className="pv-tile-row"><strong>{formatPrice(product.price)}</strong>{ratingCell(rating)}</div>
          <div className="pv-tile-row">{statusBadge(state)}<span className="pv-product-cat">{compact(qty)} sold · {compact(product.stock ?? 0)} left</span></div>
        </div>)}</div>}

      <div className="pv-foot">
        <span>Showing {rows.length} of {compact(totalProducts ?? products.length)} products{totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}</span>
        {totalPages > 1 && <Pagination value={page} onChange={onPage} total={totalPages} size="sm" />}
      </div>
    </div>
  </div>;
}
