import { createElement, useEffect, useRef, useState } from "react";
import { ActionIcon, Text, Title, Tooltip } from "@mantine/core";
import { Bot, Ear, Mic, Package, RotateCcw, SendHorizontal, Sparkles, TrendingUp, TriangleAlert, User, Volume2, VolumeX, Warehouse } from "lucide-react";
import { useChatWithAdminAssistantMutation } from "../../redux/auth/aiApi";
import ProductCards from "./ProductCards";
import AssistantHistory from "./AssistantHistory";
import useVoiceAssistant from "../../hooks/useVoiceAssistant";
import { lookVars } from "./assistantLook";
import AssistantMark from "./AssistantMark";

const suggestions = [
  { icon: TrendingUp, label: "Store overview", prompt: "Give me an overview of my store: orders, revenue and stock." },
  { icon: Warehouse, label: "Low stock", prompt: "Which products are low on stock?" },
  { icon: Package, label: "Recent orders", prompt: "Show my 10 most recent orders." },
  { icon: Sparkles, label: "Best sellers", prompt: "What are my top selling products?" },
];

const styles = `
.ai-assistant{display:flex;flex-direction:column;height:calc(100vh - 210px);min-height:480px;border:1px solid var(--admin-line,#e8e8e8);border-radius:12px;background:#fff;box-shadow:0 3px 12px #29292904;overflow:hidden}
.ai-assistant-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--admin-line,#e8e8e8)}
.ai-assistant-title{display:flex;align-items:center;gap:11px;min-width:0}
.ai-assistant-logo{display:grid;place-items:center;overflow:hidden;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--ai-accent-2,#555555),var(--ai-accent,#1a1a1a));color:#fff;flex:none}
.ai-assistant-body{flex:1;min-height:0;overflow-y:auto;padding:20px 18px;display:flex;flex-direction:column;gap:16px;scroll-behavior:smooth}
.ai-assistant-empty{margin:auto;max-width:520px;text-align:center;display:grid;gap:14px;justify-items:center}
.ai-assistant-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%}
.ai-assistant-chip{display:flex;align-items:center;gap:9px;padding:11px 13px;border:1px solid var(--admin-line,#e8e8e8);border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
.ai-assistant-chip:hover{border-color:#111111;background:#f6f6f6}
.ai-assistant-chip svg{color:#111111;flex:none}
.ai-msg{display:flex;gap:10px;align-items:flex-start;max-width:min(760px,92%)}
.ai-msg-bubble{min-width:0}
.ai-msg.user{align-self:flex-end;flex-direction:row-reverse}
.ai-msg-avatar{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;flex:none;background:#f1f1f1;color:#111111}
.ai-msg.user .ai-msg-avatar{background:#272727;color:#fff}
.ai-msg-bubble{padding:10px 14px;border-radius:14px;background:#f6f6f6;font-size:13.5px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.ai-msg.user .ai-msg-bubble{background:var(--ai-accent,#111111);color:#fff;border-top-right-radius:4px}
.ai-msg.assistant .ai-msg-bubble{border-top-left-radius:4px}
.ai-msg.error .ai-msg-bubble{background:#fff1f1;color:#b42318}
.ai-typing{display:inline-flex;gap:4px;padding:4px 0}
.ai-typing i{width:6px;height:6px;border-radius:50%;background:#b2b2b2;animation:ai-bounce 1s infinite ease-in-out}
.ai-typing i:nth-child(2){animation-delay:.15s}.ai-typing i:nth-child(3){animation-delay:.3s}
@keyframes ai-bounce{0%,80%,100%{transform:translateY(0);opacity:.5}40%{transform:translateY(-4px);opacity:1}}
.ai-assistant-foot{padding:12px 18px 14px;border-top:1px solid var(--admin-line,#e8e8e8)}
.ai-assistant-form{display:flex;align-items:flex-end;gap:10px;padding:8px 8px 8px 14px;border:1px solid var(--admin-line,#e0e0e0);border-radius:12px;background:inherit}
.ai-assistant-form:focus-within{border-color:#111111;box-shadow:0 0 0 3px #11111122}
.ai-assistant-form textarea{flex:1;resize:none;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:14px;line-height:1.5;max-height:140px;padding:5px 0}
.ai-assistant-send{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:9px;background:var(--ai-accent,#111111);color:#fff;cursor:pointer;flex:none}
.ai-assistant-send:disabled{background:#e0e0e0;cursor:not-allowed}
.admin-dashboard[data-theme="dark"] .ai-assistant{background:#1b1b1b}
.admin-dashboard[data-theme="dark"] .ai-msg-bubble{background:#2f2f2f;color:#f2f2f2}
.admin-dashboard[data-theme="dark"] .ai-msg.user .ai-msg-bubble{background:#111111}
.admin-dashboard[data-theme="dark"] .ai-msg.error .ai-msg-bubble{background:#3a2024;color:#ffb4ab}
.admin-dashboard[data-theme="dark"] .ai-msg-avatar{background:#2d2d2d;color:#f1f1f1}
.admin-dashboard[data-theme="dark"] .ai-assistant-chip:hover{background:#272727}
.ai-assistant-mic{display:grid;place-items:center;width:36px;height:36px;border:1px solid var(--ai-accent-2,#e0e0e0);border-radius:9px;background:transparent;color:var(--ai-accent,#111111);cursor:pointer;flex:none;transition:background .15s}
.ai-assistant-mic:hover{background:#f1f1f1}
.ai-assistant-mic.on{border-color:#ef4444;background:#ef4444;color:#fff;animation:ai-pulse 1.2s infinite}
@keyframes ai-pulse{0%{box-shadow:0 0 0 0 #ef444466}70%{box-shadow:0 0 0 10px #ef444400}100%{box-shadow:0 0 0 0 #ef444400}}
.ai-voice-status{display:flex;align-items:center;gap:9px;padding:8px 18px;border-bottom:1px solid var(--admin-line,#e8e8e8);background:#f6f6f6;color:#111111;font-size:12.5px;font-weight:550}
.ai-voice-status.awake{background:#dcfce7;color:#15803d}
.ai-voice-status.error{background:#fff1f1;color:#b42318}
.ai-voice-dot{width:8px;height:8px;flex:none;border-radius:50%;background:currentColor;animation:ai-pulse 1.4s infinite}
.admin-dashboard[data-theme="dark"] .ai-voice-status{background:#272727;color:#bdbdbd}
.admin-dashboard[data-theme="dark"] .ai-voice-status.awake{background:#12301f;color:#86efac}
.admin-dashboard[data-theme="dark"] .ai-voice-status.error{background:#3a2024;color:#ffb4ab}
.admin-dashboard[data-theme="dark"] .ai-assistant-mic:hover{background:#272727}
@media(max-width:640px){.ai-assistant{height:calc(100vh - 170px)}.ai-assistant-chips{grid-template-columns:1fr}.ai-msg{max-width:100%}}
`;

const storageKey = (workspaceId) => `admin-ai-chat:${workspaceId}`;
const loadMessages = (workspaceId) => {
  try { return JSON.parse(globalThis.sessionStorage?.getItem(storageKey(workspaceId)) || "[]").filter((m) => !m.error); }
  catch { return []; }
};
const saveMessages = (workspaceId, messages) => {
  try { globalThis.sessionStorage?.setItem(storageKey(workspaceId), JSON.stringify(messages.slice(-40))); }
  catch { /* storage unavailable */ }
};

export default function AdminAssistant({ workspace, voice: sharedVoice, bindSubmit, settings }) {
  const workspaceId = workspace?._id;
  const [messages, setMessages] = useState(() => loadMessages(workspaceId));
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [speakReplies, setSpeakReplies] = useState(Boolean(settings?.speakReplies));
  const submitRef = useRef(null);
  const queuedVoice = useRef(null);
  // Voice: microphone button, the "Kiku" wake word, and reading answers aloud.
  // Inside the floating widget the voice engine is shared (so "Kiku" works on every page); on its own page it has its own.
  const ownVoice = useVoiceAssistant({ onCommand: (text) => submitRef.current?.(text, true), wakePhrase: settings?.wakePhrase, voiceName: settings?.voiceName, rate: settings?.rate, pitch: settings?.pitch, lang: settings?.language });
  const voice = sharedVoice || ownVoice;
  const wakeLabel = settings?.wakePhrase || "hey kiku";
  const [send, { isLoading }] = useChatWithAdminAssistantMutation();
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { saveMessages(workspaceId, messages); }, [workspaceId, messages]);
  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [messages, isLoading]);
  useEffect(() => {
    const el = inputRef.current;
    if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; }
  }, [input]);

  const submit = async (text, viaVoice = false) => {
    const message = (text ?? input).trim();
    if (!message || !workspaceId) return;
    if (isLoading) { if (viaVoice) queuedVoice.current = message; return; } // don't lose a spoken question while the last answer is loading
    const history = messages.filter((m) => !m.error).slice(-10).map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setInput("");
    try {
      const response = await send({ workspaceId, message, history, conversationId }).unwrap();
      if (response.data.conversationId) setConversationId(response.data.conversationId);
      setMessages((prev) => [...prev, { role: "assistant", content: response.data.reply, products: response.data.products || [] }]);
      if (viaVoice || speakReplies) voice.speak(response.data.reply);
    } catch (err) {
      const content = err?.data?.message || "Sorry, I couldn't process that. Please try again.";
      setMessages((prev) => [...prev, { role: "assistant", content, error: true }]);
      if (viaVoice) voice.speak("Sorry, I couldn't process that. Please try again.");
    }
    inputRef.current?.focus();
  };
  useEffect(() => { submitRef.current = submit; bindSubmit?.(submit); return () => bindSubmit?.(null); });
  useEffect(() => { if (!isLoading && queuedVoice.current) { const text = queuedVoice.current; queuedVoice.current = null; submitRef.current?.(text, true); } }, [isLoading]);

  const reset = () => { if (!isLoading) { setMessages([]); setInput(""); setConversationId(null); } };
  const openConversation = (conversation) => { setMessages((conversation.messages || []).flatMap((m) => (m.role ? [{ role: m.role, content: m.content, ...(m.products?.length ? { products: m.products } : {}) }] : [{ role: "user", content: m.you }, { role: "assistant", content: m.ai, ...(m.products?.length ? { products: m.products } : {}) }]))); setConversationId(conversation._id); setInput(""); };

  return (
    <div className="ai-assistant" style={lookVars(settings)}>
      <style>{styles}</style>
      <div className="ai-assistant-head">
        <div className="ai-assistant-title">
          <span className="ai-assistant-logo"><AssistantMark settings={settings} size={18} /></span>
          <div style={{ minWidth: 0 }}>
            <Title order={4} style={{ lineHeight: 1.2 }}>{settings?.assistantName || "AI Assistant"}</Title>
            <Text size="xs" c="dimmed" truncate>Read-only insights for {workspace?.name}</Text>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {voice.supported && (
            <Tooltip label={voice.wakeOn ? `Stop listening for "${wakeLabel}"` : `Listen for "${wakeLabel}" (hands-free)`}>
              <ActionIcon variant={voice.wakeOn ? "filled" : "default"} size="lg" onClick={voice.toggleWake} aria-pressed={voice.wakeOn} aria-label='Toggle wake phrase'><Ear size={16} /></ActionIcon>
            </Tooltip>
          )}
          {voice.canSpeak && (
            <Tooltip label={voice.speaking ? "Stop speaking" : speakReplies ? "Replies are read aloud" : "Read replies aloud"}>
              <ActionIcon variant={speakReplies || voice.speaking ? "filled" : "default"} size="lg" aria-pressed={speakReplies}
                onClick={() => { if (voice.speaking) voice.stopSpeaking(); else setSpeakReplies((value) => !value); }} aria-label="Read replies aloud">{speakReplies || voice.speaking ? <Volume2 size={16} /> : <VolumeX size={16} />}</ActionIcon>
            </Tooltip>
          )}
          <AssistantHistory assistant="admin" workspaceId={workspaceId} activeId={conversationId} onOpen={openConversation} onDeleted={(id) => { if (id === conversationId) reset(); }} />
          <Tooltip label="New conversation">
            <ActionIcon variant="default" size="lg" onClick={reset} disabled={isLoading || !messages.length} aria-label="New conversation"><RotateCcw size={16} /></ActionIcon>
          </Tooltip>
        </div>
      </div>

      {(voice.error || voice.listening || voice.wakeOn || voice.speaking) && (
        <div className={`ai-voice-status${voice.error ? " error" : voice.awake ? " awake" : ""}`} role="status">
          {!voice.error && <span className="ai-voice-dot" />}
          <span>{voice.error || (voice.listening ? "Listening… speak now" : voice.awake ? "Yes, I'm listening…" : voice.speaking ? "Speaking…" : `Listening for "${wakeLabel}"… try: "${wakeLabel}, show my low stock"`)}</span>
        </div>
      )}

      <div className="ai-assistant-body" ref={bodyRef}>
        {!messages.length && (
          <div className="ai-assistant-empty">
            <span className="ai-assistant-logo" style={{ width: 52, height: 52, borderRadius: 14 }}><AssistantMark settings={settings} size={26} /></span>
            <div>
              <Title order={3}>{settings?.welcomeMessage || `How can I help with ${workspace?.name}?`}</Title>
              <Text size="sm" c="dimmed" mt={4}>Ask about sales, orders, stock or products. I read your live store data and never change anything.</Text>
            </div>
            <div className="ai-assistant-chips">
              {suggestions.map(({ icon: Icon, label, prompt }) => (
                <button key={label} type="button" className="ai-assistant-chip" onClick={() => submit(prompt)}>{createElement(Icon, { size: 16 })}{label}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`ai-msg ${m.role}${m.error ? " error" : ""}`}>
            <span className="ai-msg-avatar">{m.role === "user" ? <User size={15} /> : m.error ? <TriangleAlert size={15} /> : <Bot size={15} />}</span>
            <div className="ai-msg-bubble">{m.content}<ProductCards products={m.products} getHref={(p) => `/admin/products?search=${encodeURIComponent(p.name)}`} /></div>
          </div>
        ))}

        {isLoading && (
          <div className="ai-msg assistant">
            <span className="ai-msg-avatar"><Bot size={15} /></span>
            <div className="ai-msg-bubble"><span className="ai-typing" aria-label="Assistant is thinking"><i /><i /><i /></span></div>
          </div>
        )}
      </div>

      <div className="ai-assistant-foot">
        <form className="ai-assistant-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <textarea
            ref={inputRef}
            rows={1}
            value={voice.interim || input}
            maxLength={2000}
            placeholder={voice.listening ? "Listening…" : "Ask about orders, revenue, low stock… or tap the mic"}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
          />
          {voice.supported && <button type="button" className={`ai-assistant-mic${voice.listening ? " on" : ""}`} onClick={voice.toggleListening} disabled={isLoading} aria-pressed={voice.listening} aria-label={voice.listening ? "Stop listening" : "Speak your question"} title={voice.listening ? "Stop listening" : "Speak your question"}><Mic size={17} /></button>}
          <button type="submit" className="ai-assistant-send" disabled={!input.trim() || isLoading} aria-label="Send message"><SendHorizontal size={17} /></button>
        </form>
        <Text size="xs" c="dimmed" ta="center" mt={8}>AI can make mistakes. Verify important figures on the Orders and Inventory pages.</Text>
      </div>
    </div>
  );
}
