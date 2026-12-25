import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, LayoutDashboard, Lock, LogOut, Search, X } from "lucide-react";
import { lockReason } from "../../utils/plans";
import { dashboardItem, isItemActive, navGroups } from "./adminNav";

const STORAGE_KEY = "admin-nav-open";
const readOpen = () => {
  try { return JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
};

export const adminSidebarStyles = `
.admin-dashboard .admin-nav{grid-template-columns:minmax(0,1fr)}
.admin-nav-groups,.admin-nav-groups>div,.admin-nav-sublist{min-width:0}
.admin-nav-sublist{grid-template-columns:minmax(0,1fr)}
.admin-nav-search{position:relative;margin:0 4px 14px}
.admin-nav-search input{width:100%;height:36px;box-sizing:border-box;padding:0 30px 0 34px;border:1px solid #ffffff1c;border-radius:10px;color:#e8ecff;background:#ffffff0d;font:inherit;font-size:12.5px;outline:0}
.admin-nav-search input::placeholder{color:#8fc4e3}
.admin-nav-search input:focus{border-color:#7c83ff;background:#ffffff14}
.admin-nav-search>svg{position:absolute;left:11px;top:11px;color:#8fc4e3;pointer-events:none}
.admin-nav-search button{position:absolute;right:6px;top:6px;display:grid;place-items:center;width:24px;height:24px;border:0;border-radius:6px;color:#a9d4ee;background:transparent;cursor:pointer}
.admin-nav-groups{display:grid;gap:2px}
.admin-nav-group-btn{display:flex;width:100%;align-items:center;gap:10px;min-height:40px;padding:6px 10px 6px 12px;border:0;border-radius:11px;color:#e0f2fe;background:transparent;font:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;transition:background .2s,color .2s}
.admin-nav-group-btn:hover{color:#fff;background:#ffffff12}
.admin-nav-group-btn[data-has-active="true"]{color:#fff}
.admin-nav-group-btn span{flex:1;min-width:0;line-height:1.25;overflow-wrap:anywhere}
.admin-nav-group-btn .admin-nav-chevron{flex:none;transition:transform .25s ease;opacity:.7}
.admin-nav-group-btn[aria-expanded="true"] .admin-nav-chevron{transform:rotate(180deg)}
.admin-nav-sub{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s ease}
.admin-nav-sub[data-open="true"]{grid-template-rows:1fr}
.admin-nav-sub>div{min-height:0;overflow:hidden}
.admin-nav-sublist{display:grid;gap:1px;margin:2px 0 6px 21px;padding-left:12px;border-left:1px solid #ffffff1c}
.admin-nav-sublink{display:flex;align-items:center;gap:8px;min-height:32px;padding:0 10px;border-radius:8px;color:#97a3cc;font-size:12.5px;text-decoration:none;transition:background .2s,color .2s}
.admin-nav-sublink:hover{color:#fff;background:#ffffff10}
.admin-nav-sublink.active{color:#fff;font-weight:600;background:linear-gradient(135deg,#0369a1,#0369a1)}
.admin-nav-sublink span.label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.admin-nav-soon{flex:none;padding:1px 6px;border-radius:999px;color:#a9d4ee;background:#ffffff12;font-size:8.5px;font-weight:700;letter-spacing:.08em}
.admin-nav-lock{flex:none;opacity:.7}
.admin-nav-empty{padding:10px 12px;color:#8fc4e3;font-size:12px}
@media (prefers-reduced-motion:reduce){.admin-nav-sub,.admin-nav-group-btn .admin-nav-chevron{transition:none}}
`;

export default function AdminSidebarNav({ onNavigate, onSignOut, signingOut, subscription }) {
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(readOpen);
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();

  // Only the first matching item in the whole menu is highlighted (several items can share one page).
  const activeSlug = useMemo(() => {
    for (const group of navGroups) for (const item of group.items) if (isItemActive(item, pathname, search)) return item.slug;
    return null;
  }, [pathname, search]);

  const groups = useMemo(() => navGroups
    .map((group) => ({ ...group, items: query ? group.items.filter((item) => `${item.label} ${group.label}`.toLowerCase().includes(query)) : group.items }))
    .filter((group) => group.items.length), [query]);

  const toggle = (id, current) => setOpen((previous) => {
    const next = { ...previous, [id]: !current };
    try { globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });

  return (
    <>
      <div className="admin-nav-search">
        <Search size={15} aria-hidden="true" />
        <input type="search" value={filter} onChange={(event) => setFilter(event.currentTarget.value)} placeholder="Search menu…" aria-label="Search admin menu" />
        {filter && <button type="button" aria-label="Clear menu search" onClick={() => setFilter("")}><X size={14} /></button>}
      </div>
      <nav className="admin-nav" aria-label="Admin navigation">
        <Link to={dashboardItem.to} onClick={onNavigate} className={`admin-nav-link${pathname === "/admin" && !search ? " active" : ""}`} style={query ? { display: "none" } : undefined}>
          <LayoutDashboard size={18} strokeWidth={1.8} /><span>{dashboardItem.label}</span>
        </Link>
        <div className="admin-nav-groups">
          {groups.map((group) => {
            const hasActive = group.items.some((item) => item.slug === activeSlug);
            const expanded = query ? true : (open[group.id] ?? hasActive);
            const Icon = group.icon;
            return (
              <div key={group.id}>
                <button type="button" className="admin-nav-group-btn" data-has-active={hasActive} aria-expanded={expanded} aria-controls={`nav-${group.id}`} onClick={() => !query && toggle(group.id, expanded)}>
                  <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{group.label}</span>
                  {!query && <ChevronDown className="admin-nav-chevron" size={15} aria-hidden="true" />}
                </button>
                <div className="admin-nav-sub" data-open={expanded} id={`nav-${group.id}`}>
                  <div inert={!expanded || undefined}>
                    <div className="admin-nav-sublist">
                      {group.items.map((item) => (
                        <Link key={item.slug} to={item.to} onClick={onNavigate} aria-current={item.slug === activeSlug ? "page" : undefined} className={`admin-nav-sublink${item.slug === activeSlug ? " active" : ""}`}>
                          <span className="label">{item.label}</span>{item.soon ? <span className="admin-nav-soon">SOON</span> : lockReason(subscription, item.to) && <Lock size={12} className="admin-nav-lock" aria-label="Locked on your plan" />}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {!groups.length && <div className="admin-nav-empty">No menu items match “{filter}”.</div>}
        </div>
        <button type="button" disabled={signingOut} className="admin-nav-link admin-logout" onClick={onSignOut} style={{ marginTop: 10 }}>
          <LogOut size={18} strokeWidth={1.8} /><span>{signingOut ? "Signing out…" : "Logout"}</span>
        </button>
      </nav>
    </>
  );
}
