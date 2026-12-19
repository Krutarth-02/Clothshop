import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import AdminAssistant from "./AdminAssistant";

const styles = `
.ai-widget-fab{position:fixed;right:24px;bottom:24px;z-index:300;display:grid;place-items:center;width:56px;height:56px;border:0;border-radius:50%;background:linear-gradient(135deg,#7448e8,#a989ef);color:#fff;cursor:pointer;box-shadow:0 10px 26px #7448e855;transition:transform .15s}
.ai-widget-fab:hover{transform:scale(1.07)}
.ai-widget-fab:focus-visible{outline:3px solid #7448e855;outline-offset:3px}
.ai-widget-panel{position:fixed;right:24px;bottom:92px;z-index:300;width:min(410px,calc(100vw - 32px));height:min(620px,calc(100vh - 120px));border-radius:14px;box-shadow:0 18px 50px #1d122f40;animation:ai-widget-in .18s ease-out}
.ai-widget-panel .ai-assistant{height:100%;min-height:0}
@keyframes ai-widget-in{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
@media(max-width:640px){.ai-widget-fab{right:16px;bottom:16px}.ai-widget-panel{right:16px;bottom:82px;height:calc(100vh - 110px)}}
`;

export default function AdminAssistantWidget({ workspace }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [open]);

  if (!workspace?._id) return null;
  return (
    <>
      <style>{styles}</style>
      {open && <div className="ai-widget-panel" role="dialog" aria-label="AI Assistant"><AdminAssistant key={workspace._id} workspace={workspace} /></div>}
      <button type="button" className="ai-widget-fab" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close AI Assistant" : "Open AI Assistant"} aria-expanded={open}>
        {open ? <X size={24} /> : <Sparkles size={24} />}
      </button>
    </>
  );
}
