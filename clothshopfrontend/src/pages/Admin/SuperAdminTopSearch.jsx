import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { dashboardItem, superAccountItems, superNavGroups, superSystemItems } from "./superAdminNav";

export const superAdminTopbarStyles = `
.superadmin-shell .superadmin-topbar{position:sticky;top:0;z-index:10;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,580px) minmax(max-content,1fr);align-items:center;gap:24px;height:74px;margin:0 -28px 24px;padding:0 30px;border:0;border-bottom:1px solid var(--kk-line);border-radius:0;background:#fff;backdrop-filter:none;box-shadow:none}
.superadmin-shell .superadmin-topbar .superadmin-mobile-menu{display:none}
.sa-search-container{position:relative;grid-column:2;width:100%;min-width:0}
.sa-search-container .admin-search{min-width:0;width:100%}
.sa-search-container .admin-search input{min-width:0;flex:1 1 auto;width:100%}
.superadmin-shell .admin-top-actions{grid-column:3;justify-self:end;display:flex;align-items:center;flex-wrap:nowrap;gap:6px}
.sa-search-popover{position:absolute;z-index:40;top:calc(100% + 8px);left:0;right:0;max-height:min(380px,70vh);overflow-y:auto;padding:6px;border:1px solid var(--kk-line);border-radius:12px;background:#fff;box-shadow:0 18px 40px -16px rgba(12,42,63,.35);scrollbar-width:none}
.sa-search-popover::-webkit-scrollbar{display:none}
.sa-search-label{padding:8px 10px 4px;color:#5b7a90;font-size:10px;font-weight:700;letter-spacing:.08em}
.sa-search-result{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;border:0;border-radius:8px;color:inherit;background:transparent;font:inherit;font-size:13px;text-align:left;cursor:pointer}
.sa-search-result:hover,.sa-search-result[data-active="true"]{background:#e0f2fe;color:#0369a1}
.sa-search-result small{color:#5b7a90;font-size:11px;white-space:nowrap}
.sa-search-empty{padding:12px 10px;color:#5b7a90;font-size:12.5px}
.superadmin-shell[data-theme="dark"] .sa-search-popover{background:#10283a;border-color:#1f3f57;box-shadow:0 18px 40px -16px #000a}
.superadmin-shell[data-theme="dark"] .sa-search-result:hover,.superadmin-shell[data-theme="dark"] .sa-search-result[data-active="true"]{background:#123248;color:#bae6fd}
.superadmin-shell[data-theme="dark"] .sa-search-result small,.superadmin-shell[data-theme="dark"] .sa-search-label{color:#9bb9cf}
.superadmin-shell .admin-account-name{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:820px){
  .superadmin-shell .superadmin-topbar{display:flex;height:64px;margin:0 -16px 16px;padding:0 14px;gap:8px}
  .superadmin-shell .superadmin-topbar .superadmin-mobile-menu{display:inline-flex}
  .sa-search-container{flex:1 1 0;min-width:0}
  .superadmin-shell .admin-top-actions{flex:0 0 auto}
  .superadmin-shell .admin-search-hint,.superadmin-shell .admin-account-name{display:none}
  .superadmin-shell .admin-account-trigger{padding:3px 6px}
}
`;

// Jump-to-page search: type a menu item (e.g. "refund") and open it. Ctrl/Cmd+K focuses the box.
export default function SuperAdminTopSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef(null);
  const input = useRef(null);

  const items = useMemo(() => [
    { ...dashboardItem, group: "Main menu" },
    ...superNavGroups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label }))),
    ...superSystemItems.map((item) => ({ ...item, group: "System management" })),
    ...superAccountItems.map((item) => ({ ...item, group: "Account" })),
  ], []);
  const needle = query.trim().toLowerCase();
  const results = needle.length >= 2 ? items.filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(needle)).slice(0, 8) : [];

  useEffect(() => {
    const onKey = (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); input.current?.focus(); setOpen(true); } };
    const onPointer = (event) => { if (box.current && !box.current.contains(event.target)) setOpen(false); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, []);

  const go = (item) => { navigate(item.to); setQuery(""); setOpen(false); input.current?.blur(); };
  const onKeyDown = (event) => {
    if (event.key === "Escape") { setOpen(false); input.current?.blur(); }
    else if (event.key === "ArrowDown" && results.length) { event.preventDefault(); setActive((value) => (value + 1) % results.length); }
    else if (event.key === "ArrowUp" && results.length) { event.preventDefault(); setActive((value) => (value - 1 + results.length) % results.length); }
    else if (event.key === "Enter" && results[active]) { event.preventDefault(); go(results[active]); }
  };

  return (
    <div className="sa-search-container" ref={box}>
      <label className="admin-search">
        <Search size={17} aria-hidden="true" />
        <input ref={input} aria-label="Search menu and pages" placeholder="Search menu and pages" value={query} onChange={(event) => { setQuery(event.currentTarget.value); setActive(0); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} />
        <span className="admin-search-hint" aria-hidden="true">Ctrl K</span>
      </label>
      {open && needle.length >= 2 && (
        <div className="sa-search-popover" role="listbox" aria-label="Matching pages">
          {results.length ? <><div className="sa-search-label">PAGES</div>{results.map((item, index) => (
            <button key={item.slug} type="button" role="option" aria-selected={index === active} data-active={index === active} className="sa-search-result" onMouseEnter={() => setActive(index)} onClick={() => go(item)}>
              <span>{item.label}</span><small>{item.group}{item.soon ? " · soon" : ""}</small>
            </button>))}</> : <div className="sa-search-empty">No pages match “{query}”.</div>}
        </div>
      )}
    </div>
  );
}
