import { Link } from "react-router";

const styles = `
.ai-cards{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 10px;margin-top:10px;scroll-snap-type:x proximity;scrollbar-width:thin}
.ai-card{flex:0 0 150px;scroll-snap-align:start;border:1px solid #ebe9f1;border-radius:14px;background:#fff;overflow:hidden;color:inherit;text-decoration:none;display:flex;flex-direction:column;box-shadow:0 2px 8px #2820320a;transition:transform .15s,box-shadow .15s}
a.ai-card:hover{transform:translateY(-2px);box-shadow:0 8px 18px #28203222}
.ai-card-img{aspect-ratio:3/4;background:#f1efe9;display:grid;place-items:center;overflow:hidden}
.ai-card-img img{width:100%;height:100%;object-fit:cover;display:block}
.ai-card-body{padding:9px 11px 11px;display:grid;gap:2px}
.ai-card-name{font-size:12.5px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ai-card-cat{font-size:11px;color:#8a8696;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ai-card-row{display:flex;align-items:center;justify-content:space-between;margin-top:4px}
.ai-card-price{font-size:13px;font-weight:700}
.ai-card-stock{font-size:10.5px;padding:2px 7px;border-radius:99px;background:#e7f7ee;color:#0b7a43}
.ai-card-stock.out{background:#fdecec;color:#b42318}
.admin-dashboard[data-theme="dark"] .ai-card{background:#23212b;border-color:#34313f}
`;

const fallback = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='400'%3E%3Crect width='100%25' height='100%25' fill='%23e6e3dc'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' fill='%2364625d' font-family='sans-serif' font-size='14'%3ENo image%3C/text%3E%3C/svg%3E";
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

// products: [{ productId, name, price, stock, category, image }]; getHref(product) makes cards clickable.
export default function ProductCards({ products, getHref }) {
  if (!products?.length) return null;
  return (
    <div className="ai-cards">
      <style>{styles}</style>
      {products.map((p) => {
        const body = (
          <>
            <div className="ai-card-img">
              <img src={p.image || fallback} alt={p.name} loading="lazy" onError={(e) => { e.currentTarget.src = fallback; }} />
            </div>
            <div className="ai-card-body">
              <span className="ai-card-name" title={p.name}>{p.name}</span>
              {p.category && <span className="ai-card-cat">{p.category}</span>}
              <div className="ai-card-row">
                <span className="ai-card-price">{money(p.price)}</span>
                {p.stock != null && <span className={`ai-card-stock${p.stock > 0 ? "" : " out"}`}>{p.stock > 0 ? `${p.stock} in stock` : "Out"}</span>}
              </div>
            </div>
          </>
        );
        const href = getHref?.(p);
        return href
          ? <Link key={p.productId} to={href} className="ai-card">{body}</Link>
          : <div key={p.productId} className="ai-card">{body}</div>;
      })}
    </div>
  );
}
