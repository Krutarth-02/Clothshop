import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { fuzzyMatch } from "../../utils/fuzzy";
import { ChevronDown, LayoutDashboard, LogOut, Search, X } from "lucide-react";
import { dashboardItem, superAccountItems, superNavGroups, superSystemItems } from "./superAdminNav";

const STORAGE_KEY = "superadmin-nav-open";
const readOpen = () => {
  try { return JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
};

export const superAdminSidebarStyles = `
.sa-brand-copy{display:grid;min-width:0;line-height:1.2}
.sa-brand-copy strong{font-size:16px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sa-brand-copy small{color:#cccccc;font-size:10.5px;font-weight:500;letter-spacing:0}
.sa-nav{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;min-width:0}
.sa-search{position:relative;margin:0 2px 12px}
.sa-search input{width:100%;height:36px;box-sizing:border-box;padding:0 30px 0 34px;border:1px solid #ffffff1a;border-radius:9px;color:#efefef;background:#ffffff0b;font:inherit;font-size:12.5px;outline:0}
.sa-search input::placeholder{color:#b9b9b9}
.sa-search input:focus{border-color:#bdbdbd;background:#ffffff12}
.sa-search>svg{position:absolute;left:11px;top:11px;color:#b9b9b9;pointer-events:none}
.sa-search button{position:absolute;right:6px;top:6px;display:grid;place-items:center;width:24px;height:24px;border:0;border-radius:6px;color:#cccccc;background:transparent;cursor:pointer}
.sa-group-btn{display:flex;width:100%;align-items:center;gap:11px;min-height:40px;padding:6px 10px;border:0;border-radius:8px;color:#f1f1f1;background:transparent;font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background .2s,color .2s}
.sa-group-btn:hover{background:#2f2f2f;color:#fff}
.sa-group-btn[data-has-active="true"]{color:#fff}
.sa-group-btn span{flex:1;min-width:0;line-height:1.25;overflow-wrap:anywhere}
.sa-group-btn .sa-chevron{flex:none;opacity:.7;transition:transform .25s ease}
.sa-group-btn[aria-expanded="true"] .sa-chevron{transform:rotate(180deg)}
.sa-sub{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s ease}
.sa-sub[data-open="true"]{grid-template-rows:1fr}
.sa-sub>div{min-height:0;overflow:hidden}
.sa-sublist{display:grid;grid-template-columns:minmax(0,1fr);gap:1px;margin:2px 0 6px 20px;padding-left:12px;border-left:1px solid #ffffff1a;min-width:0}
.sa-sublink{display:flex;align-items:center;gap:8px;min-height:32px;padding:0 10px;border-radius:7px;color:#cccccc;font-size:12.5px;text-decoration:none;transition:background .2s,color .2s}
.sa-sublink:hover{color:#fff;background:#2f2f2f}
.sa-sublink.active{color:#111;font-weight:600;background:#fff}
.sa-sublink .label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sa-soon{flex:none;padding:1px 6px;border-radius:999px;color:#cccccc;background:#ffffff12;font-size:8.5px;font-weight:700;letter-spacing:.08em}
.sa-section-label{margin:18px 0 8px;padding:0 10px}
/* .superadmin-nav-link sets a fixed height later in the cascade, so match its specificity */
.superadmin-nav-link.sa-flat{height:auto;min-height:40px;padding-block:7px;align-items:center}
.sa-flat>svg{flex:none}
.sa-flat>span:not(.sa-soon){flex:1;min-width:0;line-height:1.25;overflow-wrap:anywhere}
.sa-flat>.sa-soon{margin-left:auto}
.sa-nav-wrap{display:grid;gap:2px;min-width:0}
.superadmin-sidebar{gap:14px}
.superadmin-sidebar .sa-section-label{margin:16px 0 6px}
@media (max-width:820px){.superadmin-topbar{gap:8px;padding:10px 0;flex-wrap:nowrap}.superadmin-topbar h2{max-width:48vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sa-crumb{display:none}.sa-theme-btn .mantine-Button-label,.sa-account-btn .mantine-Text-root{display:none}.sa-theme-btn{padding-inline:10px}.sa-theme-btn .mantine-Button-section{margin:0}.superadmin-topbar>.mantine-Group-root{flex-wrap:nowrap;align-items:center;min-width:0}.superadmin-topbar>.mantine-Group-root:first-child{flex:1 1 auto}}
.sa-empty{padding:10px;color:#b9b9b9;font-size:12px}
@media (prefers-reduced-motion:reduce){.sa-sub,.sa-group-btn .sa-chevron{transition:none}}
`;

export default function SuperAdminSidebarNav({ onNavigate, onSignOut, signingOut }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(readOpen);
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();

  // Several items share one page (e.g. All Users / Customers / All Admins); only the first match is highlighted.
  const activeSlug = useMemo(() => {
    const all = [dashboardItem, ...superNavGroups.flatMap((group) => group.items), ...superSystemItems, ...superAccountItems];
    return all.find((item) => item.to === pathname)?.slug ?? null;
  }, [pathname]);

  const groups = useMemo(() => superNavGroups
    .map((group) => ({ ...group, items: query ? group.items.filter((item) => fuzzyMatch(query, `${item.label} ${group.label}`)) : group.items }))
    .filter((group) => group.items.length), [query]);
  const matches = (item) => !query || fuzzyMatch(query, item.label);
  const system = superSystemItems.filter(matches);
  const account = superAccountItems.filter(matches);

  const toggle = (id, current) => setOpen((previous) => {
    const next = { ...previous, [id]: !current };
    try { globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });

  const flatLink = (item) => {
    const Icon = item.icon;
    return (
      <Link key={item.slug} to={item.to} onClick={onNavigate} aria-current={item.slug === activeSlug ? "page" : undefined} className={`superadmin-nav-link sa-flat${item.slug === activeSlug ? " active" : ""}`}>
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{item.label}</span>{item.soon && <span className="sa-soon">SOON</span>}
      </Link>
    );
  };
  const nothing = query && !groups.length && !system.length && !account.length;

  return (
    <div className="sa-nav-wrap">
      <div className="sa-search">
        <Search size={15} aria-hidden="true" />
        <input type="search" value={filter} onChange={(event) => setFilter(event.currentTarget.value)} placeholder="Search menu…" aria-label="Search super admin menu" />
        {filter && <button type="button" aria-label="Clear menu search" onClick={() => setFilter("")}><X size={14} /></button>}
      </div>
      <nav className="sa-nav" aria-label="Super admin navigation">
        {!query && <>
          <div className="superadmin-nav-label sa-section-label" style={{ marginTop: 0 }}>Main menu</div>
          <Link to={dashboardItem.to} onClick={onNavigate} aria-current={activeSlug === "dashboard" ? "page" : undefined} className={`superadmin-nav-link${activeSlug === "dashboard" ? " active" : ""}`}>
            <LayoutDashboard size={18} strokeWidth={1.8} aria-hidden="true" /><span>{dashboardItem.label}</span>
          </Link>
        </>}
        {groups.map((group) => {
          const hasActive = group.items.some((item) => item.slug === activeSlug);
          const expanded = query ? true : (open[group.id] ?? hasActive);
          const Icon = group.icon;
          return (
            <div key={group.id}>
              <button type="button" className="sa-group-btn" data-has-active={hasActive} aria-expanded={expanded} aria-controls={`sa-${group.id}`} onClick={() => !query && toggle(group.id, expanded)}>
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{group.label}</span>
                {!query && <ChevronDown className="sa-chevron" size={15} aria-hidden="true" />}
              </button>
              <div className="sa-sub" data-open={expanded} id={`sa-${group.id}`}>
                <div inert={!expanded || undefined}>
                  <div className="sa-sublist">
                    {group.items.map((item) => (
                      <Link key={item.slug} to={item.to} onClick={onNavigate} aria-current={item.slug === activeSlug ? "page" : undefined} className={`sa-sublink${item.slug === activeSlug ? " active" : ""}`}>
                        <span className="label">{item.label}</span>{item.soon && <span className="sa-soon">SOON</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {system.length > 0 && <><div className="superadmin-nav-label sa-section-label">System management</div>{system.map(flatLink)}</>}
        {(account.length > 0 || !query) && <div className="superadmin-nav-label sa-section-label">Account</div>}
        {account.map(flatLink)}
        {!query && (
          <button type="button" disabled={signingOut} className="superadmin-nav-link sa-flat" onClick={onSignOut} style={{ border: 0, background: "transparent", cursor: "pointer", font: "inherit", fontSize: 13, textAlign: "left", width: "100%" }}>
            <LogOut size={18} strokeWidth={1.8} aria-hidden="true" /><span>{signingOut ? "Signing out…" : "Logout"}</span>
          </button>
        )}
        {nothing && <div className="sa-empty">No menu items match “{filter}”.</div>}
      </nav>
    </div>
  );
}
