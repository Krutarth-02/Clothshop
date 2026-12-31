import { createElement } from "react";
import productsViewStyles from "./productsViewStyles";

// Shared page frame for admin sections: title, subtitle, action buttons and a row of stat cards (same look as Products).
export default function PageShell({ title, subtitle, actions, stats = [], children }) {
  return <div className="pv">
    <style>{productsViewStyles}</style>
    <div className="pv-head">
      <div><h1 className="pv-title">{title}</h1>{subtitle && <p className="pv-sub">{subtitle}</p>}</div>
      {actions && <div className="pv-actions">{actions}</div>}
    </div>
    {stats.length > 0 && <div className="pv-stats">{stats.map(({ label, value, icon, tone = "t1", note }) => <div key={label} className="pv-stat">
      <span className={`pv-stat-icon ${tone}`}>{createElement(icon, { size: 24, strokeWidth: 1.8 })}</span>
      <div><div className="pv-stat-label">{label}</div><div className="pv-stat-value">{value}</div>{note && <span className="pv-stat-note">{note}</span>}</div>
    </div>)}</div>}
    {children}
  </div>;
}
