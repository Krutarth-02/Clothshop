import { createElement, useEffect, useRef, useState } from "react";
import { Check, ChevronsUpDown, Lock, Plus, Store } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";
import { useT } from "../../i18n/i18n";
import { setActiveWorkspaceId } from "../../hooks/useActiveWorkspace";

const logoSrc = (logo) => {
  if (!logo) return "";
  if (/^(https?:|data:|blob:)/i.test(logo)) return logo;
  return `${apiBaseUrl.replace(/\/api\/?$/, "")}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

const css = `
.ws-sw{position:relative;margin:0 0 14px}
.ws-sw-trigger{display:flex;width:100%;align-items:center;gap:9px;padding:8px 9px;border:1.5px solid #2a2a2a;border-radius:12px;background:#2a2a2a;color:#fff;font:inherit;cursor:pointer;transition:background .18s,box-shadow .18s,border-color .18s}
.ws-sw-trigger:hover{background:#363636;border-color:#363636}
/* Force the dark chip so it stays readable on both the pale and the black sidebar */
.ws-sw .ws-sw-trigger{background:#2a2a2a!important;border-color:#2a2a2a!important;color:#fff!important}
.ws-sw .ws-sw-trigger:hover{background:#383838!important;border-color:#383838!important}
.ws-sw[data-open="true"] .ws-sw-trigger{border-color:#fff!important;box-shadow:0 0 0 2px #111}
.ws-sw .ws-sw-trigger .ws-sw-name{color:#fff!important}
.ws-sw .ws-sw-trigger .ws-sw-chev{color:#d4d4d4!important}
.ws-sw .ws-sw-menu,.ws-sw .ws-sw-menu .ws-sw-name,.ws-sw .ws-sw-item{color:#111!important}
.ws-sw .ws-sw-item{background:transparent!important}
.ws-sw .ws-sw-item:hover{background:#f3f4f6!important}
.ws-sw .ws-sw-item[data-active="true"]{background:#ececec!important}
.ws-sw .ws-sw-create{background:#fff!important;color:#111!important}
.ws-sw .ws-sw-create:hover{background:#f3f4f6!important}
.ws-sw[data-open="true"] .ws-sw-trigger{border-color:#fff;background:#2a2a2a;box-shadow:0 0 0 2px #111}
.ws-sw-mark{display:grid;width:24px;height:24px;flex:none;place-items:center;overflow:hidden;border-radius:7px;background:#fff;border:1px solid #e9e9e9;color:#111}
.ws-sw-mark img{width:100%;height:100%;object-fit:cover}
.ws-sw-name{min-width:0;flex:1;overflow:hidden;text-align:left;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:600}
.ws-sw-chev{color:#bdbdbd;transition:transform .28s cubic-bezier(.2,.8,.2,1)}
.ws-sw[data-open="true"] .ws-sw-chev{transform:rotate(180deg)}
.ws-sw-menu{color:#111;position:absolute;z-index:40;top:calc(100% + 6px);left:0;right:0;min-width:210px;padding:10px;border:1px solid #e9e9e9;border-radius:14px;background:#fff;box-shadow:0 18px 40px #27272726;transform-origin:top center;animation:ws-pop .22s cubic-bezier(.2,.9,.25,1.1) both}
.ws-sw-menu[data-closing="true"]{animation:ws-out .15s ease-in both}
.ws-sw-email{padding:2px 6px 8px;overflow:hidden;color:#8a8794;font-size:10px;text-overflow:ellipsis;white-space:nowrap}
.ws-sw-item{display:flex;width:100%;align-items:center;gap:9px;padding:8px 7px;border:0;border-radius:9px;background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:600;text-align:left;cursor:pointer;opacity:0;animation:ws-row .26s ease both;animation-delay:calc(var(--i) * 45ms + 60ms);transition:background .15s}
.ws-sw-item:hover{background:#f5f5f5}
.ws-sw-item[data-active="true"]{background:#f1f1f1}
.ws-sw-item .ws-sw-name{font-size:12px}
.ws-sw-check{color:#111111;animation:ws-check .35s cubic-bezier(.3,1.6,.5,1) both}
.ws-sw-create{display:flex;width:100%;align-items:center;justify-content:center;gap:6px;margin-top:8px;padding:8px 10px;border:1px dashed #d5d5d5;border-radius:999px;background:#fff;color:#2e2e2e;font:inherit;font-size:12px;font-weight:600;cursor:pointer;opacity:0;animation:ws-row .26s ease both;animation-delay:calc(var(--i) * 45ms + 60ms);transition:background .15s,border-color .15s,transform .15s}
.ws-sw-create:hover{border-color:#2b2b2b;background:#f6f6f6;transform:translateY(-1px)}
.ws-sw-create[data-locked="true"]{color:#6b6878;background:#fbfbfb}
.ws-sw-create svg{transition:transform .2s}
.ws-sw-create:hover svg{transform:rotate(90deg)}
.ws-sw-create[data-locked="true"]:hover svg{transform:none}
.ws-sw-hint{margin-top:6px;color:#8a8794;font-size:10px;text-align:center}
@keyframes ws-pop{from{opacity:0;transform:translateY(-6px) scale(.94)}to{opacity:1;transform:none}}
@keyframes ws-out{to{opacity:0;transform:translateY(-4px) scale(.96)}}
@keyframes ws-row{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:none}}
@keyframes ws-check{from{opacity:0;transform:scale(.2) rotate(-40deg)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ws-sw-menu,.ws-sw-item,.ws-sw-create,.ws-sw-check{animation:none;opacity:1}}
`;

function Mark({ workspace }) {
  const src = logoSrc(workspace?.logo);
  return <span className="ws-sw-mark">{src ? <img src={src} alt="" /> : createElement(Store, { size: 14 })}</span>;
}

export default function WorkspaceSwitcher({ workspaces, active, email, canCreate, limit, onNavigate }) {
  const navigate = useNavigate();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const root = useRef(null);

  const close = () => {
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); }, 140);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => { if (root.current && !root.current.contains(event.target)) close(); };
    const onKey = (event) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const choose = (workspace) => {
    close();
    if (String(workspace._id) === String(active?._id)) return;
    setActiveWorkspaceId(workspace._id);
    toast.success(t("Switched to {name}", { name: workspace.name }));
    navigate("/admin");
    onNavigate?.();
  };

  const create = () => {
    close();
    onNavigate?.();
    if (canCreate) navigate("/admin/onboarding?new=1");
    else navigate("/admin/billing-upgrade-plan");
  };

  if (!active) return null;
  return (
    <div className="ws-sw" ref={root} data-open={open && !closing}>
      <style>{css}</style>
      <button type="button" className="ws-sw-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <Mark workspace={active} />
        <span className="ws-sw-name">{active.name}</span>
        {createElement(ChevronsUpDown, { size: 14, className: "ws-sw-chev" })}
      </button>
      {open && (
        <div className="ws-sw-menu" role="listbox" data-closing={closing}>
          {email && <div className="ws-sw-email">{email}</div>}
          {workspaces.map((workspace, index) => {
            const isActive = String(workspace._id) === String(active._id);
            return (
              <button key={workspace._id} type="button" role="option" aria-selected={isActive} className="ws-sw-item" data-active={isActive} style={{ "--i": index }} onClick={() => choose(workspace)}>
                <Mark workspace={workspace} />
                <span className="ws-sw-name">{workspace.name}</span>
                {isActive && createElement(Check, { size: 15, className: "ws-sw-check" })}
              </button>
            );
          })}
          <button type="button" className="ws-sw-create" data-locked={!canCreate} style={{ "--i": workspaces.length }} onClick={create}>
            {canCreate ? <Plus size={14} /> : <Lock size={13} />}
            {canCreate ? t("Create Store") : t("Upgrade to add a store")}
          </button>
          {!canCreate && <div className="ws-sw-hint">Your plan includes {limit} workspace{limit === 1 ? "" : "s"}.</div>}
        </div>
      )}
    </div>
  );
}
