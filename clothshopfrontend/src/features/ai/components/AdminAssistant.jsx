import { createElement, useEffect, useRef, useState } from "react";
import { ActionIcon, Text, Title, Tooltip } from "@mantine/core";
import { Bot, Package, RotateCcw, SendHorizontal, Sparkles, TrendingUp, TriangleAlert, User, Warehouse } from "lucide-react";
import { useChatWithAdminAssistantMutation } from "../../../redux/auth/aiApi";
import ProductCards from "./ProductCards";

const suggestions = [
  { icon: TrendingUp, label: "Store overview", prompt: "Give me an overview of my store: orders, revenue and stock." },
  { icon: Warehouse, label: "Low stock", prompt: "Which products are low on stock?" },
  { icon: Package, label: "Recent orders", prompt: "Show my 10 most recent orders." },
  { icon: Sparkles, label: "Best sellers", prompt: "What are my top selling products?" },
];

const styles = `
.ai-assistant{display:flex;flex-direction:column;height:calc(100vh - 210px);min-height:480px;border:1px solid var(--admin-line,#ebe9f1);border-radius:12px;background:#fff;box-shadow:0 3px 12px #28203204;overflow:hidden}
.ai-assistant-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--admin-line,#ebe9f1)}
.ai-assistant-title{display:flex;align-items:center;gap:11px;min-width:0}
.ai-assistant-logo{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#7448e8,#a989ef);color:#fff;flex:none}
.ai-assistant-body{flex:1;min-height:0;overflow-y:auto;padding:20px 18px;display:flex;flex-direction:column;gap:16px;scroll-behavior:smooth}
.ai-assistant-empty{margin:auto;max-width:520px;text-align:center;display:grid;gap:14px;justify-items:center}
.ai-assistant-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%}
.ai-assistant-chip{display:flex;align-items:center;gap:9px;padding:11px 13px;border:1px solid var(--admin-line,#ebe9f1);border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
.ai-assistant-chip:hover{border-color:#7448e8;background:#f8f5ff}
.ai-assistant-chip svg{color:#7448e8;flex:none}
.ai-msg{display:flex;gap:10px;align-items:flex-start;max-width:min(760px,92%)}
.ai-msg-bubble{min-width:0}
.ai-msg.user{align-self:flex-end;flex-direction:row-reverse}
.ai-msg-avatar{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;flex:none;background:#f1ecff;color:#7448e8}
.ai-msg.user .ai-msg-avatar{background:#24232b;color:#fff}
.ai-msg-bubble{padding:10px 14px;border-radius:14px;background:#f6f5f9;font-size:13.5px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.ai-msg.user .ai-msg-bubble{background:#7448e8;color:#fff;border-top-right-radius:4px}
.ai-msg.assistant .ai-msg-bubble{border-top-left-radius:4px}
.ai-msg.error .ai-msg-bubble{background:#fff1f1;color:#b42318}
.ai-typing{display:inline-flex;gap:4px;padding:4px 0}
.ai-typing i{width:6px;height:6px;border-radius:50%;background:#a79bc9;animation:ai-bounce 1s infinite ease-in-out}
.ai-typing i:nth-child(2){animation-delay:.15s}.ai-typing i:nth-child(3){animation-delay:.3s}
@keyframes ai-bounce{0%,80%,100%{transform:translateY(0);opacity:.5}40%{transform:translateY(-4px);opacity:1}}
.ai-assistant-foot{padding:12px 18px 14px;border-top:1px solid var(--admin-line,#ebe9f1)}
.ai-assistant-form{display:flex;align-items:flex-end;gap:10px;padding:8px 8px 8px 14px;border:1px solid var(--admin-line,#ddd9e8);border-radius:12px;background:inherit}
.ai-assistant-form:focus-within{border-color:#7448e8;box-shadow:0 0 0 3px #7448e822}
.ai-assistant-form textarea{flex:1;resize:none;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:14px;line-height:1.5;max-height:140px;padding:5px 0}
.ai-assistant-send{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:9px;background:#7448e8;color:#fff;cursor:pointer;flex:none}
.ai-assistant-send:disabled{background:#cfc6ea;cursor:not-allowed}
.admin-dashboard[data-theme="dark"] .ai-assistant{background:#1a1921}
.admin-dashboard[data-theme="dark"] .ai-msg-bubble{background:#292733;color:#f3f1f8}
.admin-dashboard[data-theme="dark"] .ai-msg.user .ai-msg-bubble{background:#7448e8}
.admin-dashboard[data-theme="dark"] .ai-msg.error .ai-msg-bubble{background:#3a2024;color:#ffb4ab}
.admin-dashboard[data-theme="dark"] .ai-msg-avatar{background:#342a4c;color:#d8c7ff}
.admin-dashboard[data-theme="dark"] .ai-assistant-chip:hover{background:#2d263a}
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

export default function AdminAssistant({ workspace }) {
  const workspaceId = workspace?._id;
  const [messages, setMessages] = useState(() => loadMessages(workspaceId));
  const [input, setInput] = useState("");
  const [send, { isLoading }] = useChatWithAdminAssistantMutation();
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { saveMessages(workspaceId, messages); }, [workspaceId, messages]);
  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [messages, isLoading]);
  useEffect(() => {
    const el = inputRef.current;
    if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; }
  }, [input]);

  const submit = async (text) => {
    const message = (text ?? input).trim();
    if (!message || isLoading || !workspaceId) return;
    const history = messages.filter((m) => !m.error).slice(-10).map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setInput("");
    try {
      const response = await send({ workspaceId, message, history }).unwrap();
      setMessages((prev) => [...prev, { role: "assistant", content: response.data.reply, products: response.data.products || [] }]);
    } catch (err) {
      const content = err?.data?.message || "Sorry, I couldn't process that. Please try again.";
      setMessages((prev) => [...prev, { role: "assistant", content, error: true }]);
    }
    inputRef.current?.focus();
  };

  const reset = () => { if (!isLoading) { setMessages([]); setInput(""); } };

  return (
    <div className="ai-assistant">
      <style>{styles}</style>
      <div className="ai-assistant-head">
        <div className="ai-assistant-title">
          <span className="ai-assistant-logo"><Sparkles size={18} /></span>
          <div style={{ minWidth: 0 }}>
            <Title order={4} style={{ lineHeight: 1.2 }}>AI Assistant</Title>
            <Text size="xs" c="dimmed" truncate>Read-only insights for {workspace?.name}</Text>
          </div>
        </div>
        <Tooltip label="New conversation">
          <ActionIcon variant="default" size="lg" onClick={reset} disabled={isLoading || !messages.length} aria-label="New conversation"><RotateCcw size={16} /></ActionIcon>
        </Tooltip>
      </div>

      <div className="ai-assistant-body" ref={bodyRef}>
        {!messages.length && (
          <div className="ai-assistant-empty">
            <span className="ai-assistant-logo" style={{ width: 52, height: 52, borderRadius: 14 }}><Bot size={26} /></span>
            <div>
              <Title order={3}>How can I help with {workspace?.name}?</Title>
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
            value={input}
            maxLength={2000}
            placeholder="Ask about orders, revenue, low stock…"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
          />
          <button type="submit" className="ai-assistant-send" disabled={!input.trim() || isLoading} aria-label="Send message"><SendHorizontal size={17} /></button>
        </form>
        <Text size="xs" c="dimmed" ta="center" mt={8}>AI can make mistakes. Verify important figures on the Orders and Inventory pages.</Text>
      </div>
    </div>
  );
}
