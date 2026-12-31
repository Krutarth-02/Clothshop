import { createElement, useState } from "react";
import { Alert, Badge, Button, Group, Text } from "@mantine/core";
import { Check, Coins, Info } from "lucide-react";
import toast from "react-hot-toast";
import { ModuleHeader, Panel } from "./ui";
import { CURRENCIES, currencyInfo } from "../../../utils/currencies";
import { formatPrice } from "../../../components/product/productOptions";
import { useT } from "../../../i18n/i18n";
import { useUpdateWorkspaceMutation } from "../../../redux/auth/workspaceApi";

const css = `
.cur-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}
.cur-card{position:relative;display:flex;align-items:center;gap:12px;padding:14px;border:1.5px solid #e5e7eb;border-radius:14px;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer;animation:cur-in .4s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i)*35ms);transition:transform .2s,box-shadow .2s,border-color .2s}
.cur-card:hover{transform:translateY(-2px);box-shadow:0 10px 22px #0000000f;border-color:#9ca3af}
.cur-card[data-active="true"]{border-color:#111;box-shadow:0 0 0 3px #1111111a}
.cur-card:focus-visible{outline:2px solid #111;outline-offset:2px}
.cur-symbol{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:12px;background:#f3f4f6;font-size:18px;font-weight:700}
.cur-card[data-active="true"] .cur-symbol{background:#111;color:#fff}
.cur-tick{position:absolute;top:10px;right:10px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#111;color:#fff;animation:cur-pop .35s cubic-bezier(.3,1.6,.5,1) both}
.cur-preview{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.cur-sample{padding:14px;border:1px solid #e5e7eb;border-radius:12px;background:#fff}
.cur-amount{display:block;font-size:22px;font-weight:700;letter-spacing:-.02em;animation:cur-swap .3s ease both}
@keyframes cur-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes cur-pop{from{transform:scale(.2) rotate(-40deg);opacity:0}to{transform:none;opacity:1}}
@keyframes cur-swap{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.cur-card,.cur-tick,.cur-amount{animation:none}}
`;

export function CurrencySettings({ workspace }) {
  const t = useT();
  const saved = workspace?.currency || "INR";
  const [picked, setPicked] = useState(saved);
  const [updateWorkspace, { isLoading }] = useUpdateWorkspaceMutation();
  const info = currencyInfo(picked);
  const dirty = picked !== saved;
  const sample = (value) => formatPrice(value, { currency: picked });

  const save = async () => {
    try {
      await updateWorkspace({ workspaceId: workspace._id, body: { currency: picked } }).unwrap();
      toast.success(t("Currency changed to {name}", { name: `${info.name} (${info.code})` }));
    } catch (error) {
      toast.error(error?.data?.message || "Unable to save the currency.");
    }
  };

  return (
    <>
      <style>{css}</style>
      <ModuleHeader eyebrow="Settings" title="Currency Settings" subtitle="Choose the currency your store sells in. Prices across the admin panel, the storefront and online payments use it." />

      <Panel title={t("Store currency")} right={<Badge variant="light" color="dark" leftSection={createElement(Coins, { size: 12 })}>{t("Current currency")}: {saved}</Badge>}>
        <div className="cur-grid" role="radiogroup" aria-label={t("Store currency")}>
          {CURRENCIES.map((item, index) => (
            <button key={item.code} type="button" role="radio" aria-checked={picked === item.code} className="cur-card" data-active={picked === item.code} style={{ "--i": index }} onClick={() => setPicked(item.code)}>
              <span className="cur-symbol">{item.symbol}</span>
              <span><Text fw={700} size="sm">{item.code}</Text><Text size="xs" c="dimmed">{item.name}</Text></span>
              {picked === item.code && <span className="cur-tick">{createElement(Check, { size: 12 })}</span>}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title={t("Preview")} right={<Button size="sm" radius="xl" color="dark" disabled={!dirty || !workspace?._id} loading={isLoading} onClick={save}>{t("Save currency")}</Button>}>
        <div className="cur-preview" key={picked}>
          {[499, 1299.5, 25000].map((value) => (
            <div className="cur-sample" key={value}><Text size="xs" c="dimmed">{t("Sample price")}</Text><span className="cur-amount">{sample(value)}</span></div>
          ))}
        </div>
        <Alert mt="md" variant="light" color="gray" icon={createElement(Info, { size: 16 })}>
          {t("Prices are not converted. Your existing product prices stay the same numbers and are shown in the new currency, so update them if you change currency. Online payments are charged in this currency too.")}
        </Alert>
        {dirty && <Group mt="sm"><Text size="xs" c="dimmed">{t("Not saved yet.")}</Text></Group>}
      </Panel>
    </>
  );
}
