import { createElement, useState } from "react";
import { Badge, Button, Group, Text } from "@mantine/core";
import { Check, Globe2, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { ModuleHeader, Panel } from "./ui";
import { LANGUAGES, setLanguage, translate, useLanguage, useT } from "../../../i18n/i18n";
import { useUpdateWorkspaceMutation } from "../../../redux/auth/workspaceApi";

const css = `
.lang-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.lang-card{position:relative;display:flex;flex-direction:column;gap:4px;padding:16px;border:1.5px solid #e5e7eb;border-radius:14px;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer;animation:lang-in .4s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i)*50ms);transition:transform .2s,box-shadow .2s,border-color .2s}
.lang-card:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 10px 22px #0000000f;border-color:#9ca3af}
.lang-card[data-active="true"]{border-color:#111;box-shadow:0 0 0 3px #1111111a}
.lang-card:disabled{cursor:not-allowed;opacity:.55;background:#fafafa}
.lang-card:focus-visible{outline:2px solid #111;outline-offset:2px}
.lang-native{font-size:22px;font-weight:700;line-height:1.2}
.lang-tick{position:absolute;top:12px;right:12px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#111;color:#fff;animation:lang-pop .35s cubic-bezier(.3,1.6,.5,1) both}
.lang-preview{display:grid;grid-template-columns:150px 1fr;min-height:190px;overflow:hidden;border:1px solid #e5e7eb;border-radius:14px;background:#fff}
.lang-preview-side{display:grid;align-content:start;gap:6px;padding:12px;background:#f8f9fb;border-right:1px solid #eceef2}
.lang-preview-side span{padding:7px 9px;border-radius:8px;color:#4b5563;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lang-preview-side span:first-child{border:1px solid #e2e5ea;background:#fff;color:#111;font-weight:600}
.lang-preview-main{padding:16px}
.lang-swap{animation:lang-swap .35s ease both}
@keyframes lang-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes lang-pop{from{transform:scale(.2) rotate(-40deg);opacity:0}to{transform:none;opacity:1}}
@keyframes lang-swap{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.lang-card,.lang-tick,.lang-swap{animation:none}}
`;

const PREVIEW_ITEMS = ["Dashboard", "All Products", "All Orders", "All Customers", "Settings"];

export function LanguageSettings({ workspace }) {
  const t = useT();
  const current = useLanguage();
  const [picked, setPicked] = useState(current);
  const [updateWorkspace, { isLoading: saving }] = useUpdateWorkspaceMutation();
  const active = LANGUAGES.find((item) => item.code === picked) || LANGUAGES[0];

  const choose = (item) => {
    if (!item.ready) return;
    setPicked(item.code);
    setLanguage(item.code); // the whole panel switches straight away
    toast.success(translate(item.code, "Language changed to {name}", { name: item.native }));
  };

  const saveDefault = async () => {
    if (!workspace?._id) return;
    try {
      await updateWorkspace({ workspaceId: workspace._id, body: { language: picked } }).unwrap();
      toast.success(t("Saved as your store's default language."));
    } catch (error) {
      toast.error(error?.data?.message || "Unable to save the language.");
    }
  };

  return (
    <>
      <style>{css}</style>
      <ModuleHeader eyebrow="Settings" title="Language Settings" subtitle="The whole admin panel switches to the language you pick. Your choice is remembered on this device." />
      <Panel title={t("Choose your language")} right={<Badge variant="light" color="dark" leftSection={createElement(Globe2, { size: 12 })}>{t("Current language")}: {LANGUAGES.find((item) => item.code === current)?.native}</Badge>}>
        <div className="lang-grid" role="radiogroup" aria-label={t("Choose your language")}>
          {LANGUAGES.map((item, index) => (
            <button key={item.code} type="button" role="radio" aria-checked={picked === item.code} className="lang-card" data-active={picked === item.code} style={{ "--i": index }} disabled={!item.ready} onClick={() => choose(item)}>
              <span className="lang-native">{item.native}</span>
              <Text size="xs" c="dimmed">{item.name}</Text>
              {picked === item.code && <span className="lang-tick">{createElement(Check, { size: 13 })}</span>}
              {!item.ready && <Group gap={4} mt={4}>{createElement(Lock, { size: 11 })}<Text size="xs" c="dimmed">{t("Coming soon")}</Text></Group>}
            </button>
          ))}
        </div>
        <Text size="xs" c="dimmed" mt="md">{t("Menus, buttons and page titles are translated. Product names and data you typed stay as you wrote them.")}</Text>
      </Panel>

      <Panel title={t("Preview")} right={workspace?._id && <Button size="xs" variant="default" radius="xl" loading={saving} onClick={saveDefault}>{t("Save as store default")}</Button>}>
        <div className="lang-preview" key={picked}>
          <div className="lang-preview-side">{PREVIEW_ITEMS.map((label) => <span key={label} className="lang-swap">{translate(picked, label)}</span>)}</div>
          <div className="lang-preview-main lang-swap">
            <Text size="xs" c="dimmed" fw={600} style={{ letterSpacing: ".1em" }}>{translate(picked, "STORE ADMINISTRATION")}</Text>
            <Text fw={700} size="xl" mt={4}>{translate(picked, "Dashboard")}</Text>
            <Text size="sm" c="dimmed" mt={4}>{active.sample}</Text>
            <Group gap="xs" mt="md"><Button size="xs" radius="xl" color="dark">{translate(picked, "Refresh")}</Button><Button size="xs" radius="xl" variant="default">{translate(picked, "Upgrade")}</Button></Group>
          </div>
        </div>
      </Panel>
    </>
  );
}
