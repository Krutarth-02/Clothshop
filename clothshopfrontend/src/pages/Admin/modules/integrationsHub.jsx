import { createElement, useState } from "react";
import { Modal } from "@mantine/core";
import { BarChart3, CreditCard, Key, Mail, MessageCircle, MessageSquare, Webhook } from "lucide-react";
import { useGetWhatsAppStatusQuery } from "../../../redux/auth/whatsappApi";
import PageShell from "../PageShell";
import { WhatsAppIntegration } from "./whatsappModule";

const styles = `
.ih-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px}
.ih-card{display:flex;flex-direction:column;gap:14px;padding:20px;border:1px solid var(--pv-line);border-radius:16px;background:#fff;box-shadow:0 6px 18px #2626260a}
.ih-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ih-icon{display:grid;width:48px;height:48px;place-items:center;border-radius:14px;background:#f1f1f1;color:#1a1a1a}
.ih-icon.green{background:#dcfce7;color:#16a34a}.ih-icon.violet{background:#f3f3f3;color:#949494}.ih-icon.amber{background:#fef3c7;color:#d97706}.ih-icon.indigo{background:#f0f0f0;color:#969696}.ih-icon.rose{background:#ffe4e6;color:#e11d48}
.ih-name{margin:0;font-size:16px;font-weight:700;color:var(--pv-ink)}
.ih-desc{margin:4px 0 0;color:var(--pv-muted);font-size:13px;line-height:1.5}
.ih-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}
.admin-dashboard[data-theme="dark"] .ih-card{background:#252525}
.admin-dashboard[data-theme="dark"] .ih-icon{background:#353535}
`;

// Every integration in one place. Only WhatsApp is wired to a real service today; the rest are listed so nothing is hidden.
const catalog = [
  { key: "whatsapp", name: "WhatsApp", description: "Send customers an order-received message on WhatsApp when they place an order.", icon: MessageCircle, tone: "green" },
  { key: "payment", name: "Payment Gateway", description: "Accept card, UPI and wallet payments from customers at checkout.", icon: CreditCard, tone: "indigo" },
  { key: "email", name: "Email", description: "Send order confirmations and campaigns from your own sender address.", icon: Mail, tone: "violet" },
  { key: "sms", name: "SMS", description: "Text customers delivery updates and one-time codes.", icon: MessageSquare, tone: "amber" },
  { key: "analytics", name: "Google Analytics", description: "Track visits, conversions and sales in your Google Analytics property.", icon: BarChart3, tone: "rose" },
  { key: "webhooks", name: "Webhooks", description: "Notify your own systems when orders, payments or stock change.", icon: Webhook, tone: "blue" },
  { key: "api", name: "API Keys", description: "Create keys so other tools can read and update your store data.", icon: Key, tone: "violet" },
];

export function IntegrationsHub() {
  const [opened, setOpened] = useState(null);
  const { data: response } = useGetWhatsAppStatusQuery();
  const whatsappConnected = Boolean(response?.data?.configured);
  const live = (key) => key === "whatsapp";
  const connected = catalog.filter((item) => live(item.key) && whatsappConnected).length;

  return <PageShell title="Integrations" subtitle="Connect your store to the services you use. Click Connect or Manage on any card."
    stats={[
      { label: "Available", value: catalog.length, icon: Webhook, tone: "t1", note: "Integrations" },
      { label: "Connected", value: connected, icon: MessageCircle, tone: "t2", note: connected ? "Working now" : "None yet" },
      { label: "Coming Soon", value: catalog.filter((item) => !live(item.key)).length, icon: Key, tone: "t4", note: "Being prepared" },
    ]}>
    <style>{styles}</style>
    <div className="ih-grid">{catalog.map((item) => {
      const isLive = live(item.key);
      const on = isLive && whatsappConnected;
      return <div key={item.key} className="ih-card">
        <div className="ih-top"><span className={`ih-icon ${item.tone}`}>{createElement(item.icon, { size: 24, strokeWidth: 1.8 })}</span>
          <span className={`pv-badge ${on ? "in" : isLive ? "low" : "out"}`} style={isLive ? undefined : { background: "#f2f2f2", color: "#787878" }}>{on ? "Connected" : isLive ? "Not connected" : "Coming soon"}</span></div>
        <div><h3 className="ih-name">{item.name}</h3><p className="ih-desc">{item.description}</p></div>
        <div className="ih-foot">
          <button type="button" className={`pv-btn${on ? "" : " primary"}`} disabled={!isLive} onClick={() => setOpened(item.key)} style={isLive ? undefined : { opacity: 0.55, cursor: "not-allowed" }}>{on ? "Manage" : "Connect"}</button>
        </div>
      </div>;
    })}</div>
    <Modal opened={opened === "whatsapp"} onClose={() => setOpened(null)} title="WhatsApp" size="xl" centered radius="lg"><WhatsAppIntegration /></Modal>
  </PageShell>;
}
