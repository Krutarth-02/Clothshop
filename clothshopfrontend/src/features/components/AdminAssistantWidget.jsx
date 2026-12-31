import { useEffect, useRef, useState } from "react";
import { Ear, Settings2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGetAssistantSettingsQuery } from "../../redux/auth/assistantApi";
import AdminAssistant from "./AdminAssistant";
import { lookVars } from "./assistantLook";
import AssistantMark from "./AssistantMark";
import useVoiceAssistant from "../../hooks/useVoiceAssistant";

const WAKE_KEY = "kiku-always-listening";

const styles = `
.ai-widget-fab{position:fixed;right:24px;bottom:24px;z-index:300;display:grid;place-items:center;overflow:hidden;width:56px;height:56px;border:0;border-radius:50%;background:linear-gradient(135deg,var(--ai-accent-2,#555555),var(--ai-accent,#1a1a1a));color:#fff;cursor:pointer;box-shadow:0 10px 26px color-mix(in srgb,var(--ai-accent,#111111) 35%,transparent);transition:transform .15s}
.ai-widget-fab:hover{transform:scale(1.07)}
.ai-widget-fab:focus-visible{outline:3px solid #11111155;outline-offset:3px}
.ai-widget-panel{position:fixed;right:24px;bottom:92px;z-index:300;width:min(410px,calc(100vw - 32px));height:min(620px,calc(100vh - 120px));border-radius:14px;box-shadow:0 18px 50px #11111140;animation:ai-widget-in .18s ease-out}
.ai-widget-panel .ai-assistant{height:100%;min-height:0}
@keyframes ai-widget-in{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
.ai-widget-kiku{position:fixed;right:90px;bottom:36px;z-index:300;display:flex;align-items:center;gap:7px;height:32px;padding:0 12px;border:1px solid #e0e0e0;border-radius:16px;background:#fff;color:#111111;font:inherit;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px #1111111f}
.ai-widget-setup{position:fixed;right:24px;bottom:24px;z-index:300;display:flex;align-items:center;gap:8px;height:44px;padding:0 18px;border:0;border-radius:22px;background:linear-gradient(135deg,#555555,#1a1a1a);color:#fff;font:inherit;font-size:13.5px;font-weight:650;cursor:pointer;box-shadow:0 10px 26px #11111155}
.ai-widget-setup:hover{filter:brightness(1.06)}
.ai-widget-setup{overflow:hidden;isolation:isolate;animation:ai-setup-ring 2s ease-out infinite,ai-setup-blink 2.4s ease-in-out infinite;transition:transform .2s,filter .2s}
.ai-widget-setup::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(110deg,transparent 35%,#ffffff40 50%,transparent 65%);transform:translateX(-120%);animation:ai-setup-shine 3s ease-in-out infinite}
.ai-widget-setup svg{animation:ai-setup-icon 1.6s ease-in-out infinite}
.ai-widget-setup:hover{transform:translateY(-2px);animation-play-state:paused}
.ai-widget-setup:focus-visible{outline:2px solid #fff;outline-offset:3px;box-shadow:0 0 0 5px #111,0 10px 26px #11111155}
@keyframes ai-setup-ring{0%{box-shadow:0 10px 26px #11111155,0 0 0 0 #11111188}70%{box-shadow:0 10px 26px #11111155,0 0 0 14px #11111100}100%{box-shadow:0 10px 26px #11111155,0 0 0 0 #11111100}}
@keyframes ai-setup-blink{0%,100%{opacity:1}50%{opacity:.72}}
@keyframes ai-setup-shine{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
@keyframes ai-setup-icon{0%,100%{transform:rotate(0)}25%{transform:rotate(-18deg) scale(1.15)}60%{transform:rotate(14deg) scale(1.1)}}
@media (prefers-reduced-motion:reduce){.ai-widget-setup,.ai-widget-setup::after,.ai-widget-setup svg{animation:none}}
.ai-widget-kiku.on{background:var(--ai-accent,#111111);border-color:var(--ai-accent,#111111);color:#fff}
.ai-widget-kiku.awake{background:#16a34a;border-color:#16a34a;color:#fff}
.ai-widget-kiku.error{background:#fff1f1;border-color:#fca5a5;color:#b42318}
.ai-widget-heard{position:fixed;right:90px;bottom:74px;z-index:300;max-width:260px;padding:6px 11px;border-radius:10px;background:#111111;color:#f1f1f1;font-size:12px;box-shadow:0 4px 14px #11111133;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ai-widget-kiku i{width:7px;height:7px;border-radius:50%;background:currentColor;animation:ai-widget-pulse 1.4s infinite}
@keyframes ai-widget-pulse{0%,100%{opacity:1}50%{opacity:.3}}
.ai-widget-root[data-side="left"] .ai-widget-fab,.ai-widget-root[data-side="left"] .ai-widget-setup{right:auto;left:24px}
.ai-widget-root[data-side="left"] .ai-widget-panel{right:auto;left:24px}
.ai-widget-root[data-side="left"] .ai-widget-kiku,.ai-widget-root[data-side="left"] .ai-widget-heard{right:auto;left:90px}
@media(max-width:640px){.ai-widget-root[data-side="left"] .ai-widget-fab{left:16px}.ai-widget-root[data-side="left"] .ai-widget-panel{left:16px}.ai-widget-root[data-side="left"] .ai-widget-kiku{left:80px}}
@media(max-width:640px){.ai-widget-kiku{right:80px;bottom:28px}.ai-widget-fab{right:16px;bottom:16px}.ai-widget-panel{right:16px;bottom:82px;height:calc(100vh - 110px)}}
`;

export default function AdminAssistantWidget({ workspace }) {
  const [open, setOpen] = useState(false);
  const submitRef = useRef(null); // the open assistant's send function
  const pending = useRef(null); // a spoken question waiting for the panel to open

  // One always-on voice engine for every admin page: say "Kiku" and the assistant opens (like "Hey Siri").
  const { data: settingsResponse } = useGetAssistantSettingsQuery(workspace?._id, { skip: !workspace?._id });
  const settings = settingsResponse?.data;
  const ready = Boolean(settings?.setupCompleted);
  const navigate = useNavigate();
  const voice = useVoiceAssistant({
    wakePhrase: settings?.wakePhrase, voiceName: settings?.voiceName, rate: settings?.rate, pitch: settings?.pitch, lang: settings?.language,
    onWake: () => setOpen(true),
    onCommand: (text) => { if (submitRef.current) submitRef.current(text, true); else { pending.current = text; setOpen(true); } },
  });
  const bindSubmit = (fn) => {
    submitRef.current = fn;
    if (fn && pending.current) { const text = pending.current; pending.current = null; fn(text, true); }
  };
  const { supported, wakeOn, toggleWake } = voice;
  const hasWorkspace = Boolean(workspace?._id) && ready;
  const wakeOnRef = useRef(false);
  useEffect(() => { wakeOnRef.current = wakeOn; }, [wakeOn]);

  // Like "Hey Siri": listening starts by itself when the admin opens, unless the user switched it off.
  // (The very first time, the browser asks for microphone permission; after allowing it, nothing needs clicking again.)
  useEffect(() => {
    if (!supported || !hasWorkspace || localStorage.getItem(WAKE_KEY) === "0" || settings?.handsFree === false) return undefined;
    let cancelled = false;
    const begin = () => { if (!cancelled) toggleWake(); };
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: "microphone" }).then((status) => { if (status.state !== "denied") begin(); }, begin);
    } else begin();
    // Some browsers refuse to start the microphone with no interaction at all: then the first click or key press
    // anywhere on the page (not on a particular button) starts it.
    const onFirstTouch = () => { if (!cancelled && !wakeOnRef.current) toggleWake(); };
    globalThis.addEventListener("pointerdown", onFirstTouch, { once: true });
    globalThis.addEventListener("keydown", onFirstTouch, { once: true });
    return () => { cancelled = true; globalThis.removeEventListener("pointerdown", onFirstTouch); globalThis.removeEventListener("keydown", onFirstTouch); };
  }, [supported, hasWorkspace, toggleWake, settings?.handsFree]);
  const switchListening = () => { localStorage.setItem(WAKE_KEY, wakeOn ? "0" : "1"); toggleWake(); };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [open]);

  if (!workspace?._id || !settings) return null;
  // Until the workspace has set its assistant up, offer the setup instead of the assistant itself.
  if (!ready) {
    return <div className="ai-widget-root">
      <style>{styles}</style>
      <button type="button" className="ai-widget-setup" aria-label="Set up your AI assistant" onClick={() => navigate("/admin/ai-ai-settings")}><Settings2 size={16} /><span>Set up your AI assistant</span></button>
    </div>;
  }
  const name = settings.assistantName || "Assistant";
  const phrase = (settings.wakePhrase || "hey kiku").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <div className="ai-widget-root" data-side={settings.position === "left" ? "left" : "right"} style={lookVars(settings)}>
      <style>{styles}</style>
      {open && <div className="ai-widget-panel" role="dialog" aria-label={name}><AdminAssistant key={workspace._id} workspace={workspace} voice={voice} bindSubmit={bindSubmit} settings={settings} /></div>}
      {supported && wakeOn && voice.heard && !voice.awake && !open && <div className="ai-widget-heard" aria-live="polite">Heard: “{voice.heard}”</div>}
      {supported && (
        <button type="button" className={`ai-widget-kiku${voice.error ? " error" : voice.awake ? " awake" : wakeOn ? " on" : ""}`} onClick={switchListening} aria-pressed={wakeOn}
          title={wakeOn ? `Stop listening for "${phrase}"` : `Turn on hands-free: say "${phrase}" on any page`}>
          {wakeOn ? <i /> : <Ear size={14} />}<span>{voice.error ? "Mic blocked" : voice.awake ? "Listening…" : wakeOn ? `Say "${phrase}"` : phrase}</span>
        </button>
      )}
      <button type="button" className="ai-widget-fab" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close AI Assistant" : "Open AI Assistant"} aria-expanded={open}>
        {open ? <X size={24} /> : <AssistantMark settings={settings} size={24} />}
      </button>
    </div>
  );
}
