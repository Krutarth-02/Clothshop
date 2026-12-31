import { createElement, useEffect, useMemo, useState } from "react";
import { Alert, Avatar, Badge, Button, FileButton, Group, Loader, Select, Text, TextInput, Textarea, UnstyledButton } from "@mantine/core";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Crown, ImagePlus, LogOut, Store } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import BrandLogo from "../../components/common/BrandLogo";
import { setActiveWorkspaceId } from "../../hooks/useActiveWorkspace";
import { api } from "../../redux/api/api";
import { apiBaseUrl, clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import { useGetProfileQuery, useLogoutMutation } from "../../redux/auth/authApi";
import { useCreateWorkspaceMutation, useGetMyWorkspacesQuery, useUpdateWorkspaceMutation } from "../../redux/auth/workspaceApi";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugify = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const logoSrc = (logo) => {
  if (!logo) return "";
  if (/^(https?:|data:|blob:)/i.test(logo)) return logo;
  return `${apiBaseUrl.replace(/\/api\/?$/, "")}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

const LANGUAGES = [
  { value: "en", label: "English" }, { value: "hi", label: "Hindi" }, { value: "gu", label: "Gujarati" },
  { value: "mr", label: "Marathi" }, { value: "ta", label: "Tamil" }, { value: "es", label: "Spanish" },
  { value: "fr", label: "French" }, { value: "de", label: "German" }, { value: "ar", label: "Arabic" },
];
// country code → [name, currency]
const COUNTRIES = {
  IN: ["India", "INR"], US: ["United States", "USD"], GB: ["United Kingdom", "GBP"], CA: ["Canada", "CAD"],
  AU: ["Australia", "AUD"], AE: ["United Arab Emirates", "AED"], SG: ["Singapore", "SGD"], DE: ["Germany", "EUR"],
  FR: ["France", "EUR"], ES: ["Spain", "EUR"], IT: ["Italy", "EUR"], NL: ["Netherlands", "EUR"],
  NZ: ["New Zealand", "NZD"], ZA: ["South Africa", "ZAR"], BD: ["Bangladesh", "BDT"], LK: ["Sri Lanka", "LKR"],
  NP: ["Nepal", "NPR"], SA: ["Saudi Arabia", "SAR"], JP: ["Japan", "JPY"],
};
const CURRENCIES = {
  INR: "₹ Indian Rupee", USD: "$ US Dollar", GBP: "£ British Pound", EUR: "€ Euro", CAD: "$ Canadian Dollar",
  AUD: "$ Australian Dollar", AED: "د.إ UAE Dirham", SGD: "$ Singapore Dollar", NZD: "$ New Zealand Dollar",
  ZAR: "R South African Rand", BDT: "৳ Bangladeshi Taka", LKR: "Rs Sri Lankan Rupee", NPR: "Rs Nepalese Rupee",
  SAR: "﷼ Saudi Riyal", JPY: "¥ Japanese Yen",
};
const countryOptions = Object.entries(COUNTRIES).map(([value, [label]]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
const currencyOptions = Object.entries(CURRENCIES).map(([value, label]) => ({ value, label }));

const STEPS = [
  { title: "Store preferences", hint: "Tell us about you and your shop" },
  { title: "Name your store", hint: "You can change this later" },
  { title: "Make it yours", hint: "Add a logo and a short intro, or skip" },
  { title: "Review and launch", hint: "Check everything and create your store" },
];

const css = `
.ob-page{min-height:100dvh;display:flex;flex-direction:column;background:var(--mantine-color-body)}
.ob-top{display:flex;align-items:center;justify-content:space-between;padding:16px 32px;border-bottom:1px solid var(--mantine-color-default-border)}
.ob-main{flex:1;display:grid;grid-template-columns:minmax(300px,1fr) minmax(380px,1fr)}
.ob-left{background:var(--mantine-color-gray-0);padding:48px clamp(24px,6vw,96px);border-right:1px solid var(--mantine-color-default-border);display:flex;flex-direction:column;justify-content:space-between}
[data-mantine-color-scheme="dark"] .ob-left{background:var(--mantine-color-dark-8)}
.ob-right{padding:48px clamp(24px,6vw,96px);display:flex;flex-direction:column}
.ob-steps{list-style:none;margin:28px 0 0;padding:0;display:flex;flex-direction:column;gap:26px}
.ob-step{display:flex;gap:16px;align-items:flex-start;opacity:.55}
.ob-step[data-state="current"],.ob-step[data-state="done"]{opacity:1}
.ob-dot{flex:none;width:30px;height:30px;border-radius:50%;border:1.5px solid currentColor;display:grid;place-items:center;font-size:13px;font-weight:600}
.ob-step[data-state="current"] .ob-dot{border-width:2px}
.ob-step[data-state="done"] .ob-dot{background:#111;border-color:#111;color:#fff}
[data-mantine-color-scheme="dark"] .ob-step[data-state="done"] .ob-dot{background:#fff;border-color:#fff;color:#111}
.ob-foot{display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:32px}
.ob-primary{background:#111;color:#fff;border-radius:999px;height:44px;padding:0 28px;font-weight:600;box-shadow:0 6px 16px rgba(0,0,0,.18)}
.ob-primary:hover{background:#000}
[data-mantine-color-scheme="dark"] .ob-primary{background:#fff;color:#111}
.ob-field input,.ob-field textarea{border-radius:12px}
.ob-pane{animation:ob-in .38s cubic-bezier(.2,.8,.2,1) both}
.ob-left>div{animation:ob-left .5s cubic-bezier(.2,.8,.2,1) both}
.ob-step{transition:opacity .3s}
.ob-step[data-state="current"] .ob-dot{animation:ob-pulse 1.8s ease-in-out infinite}
.ob-step[data-state="done"] .ob-dot{animation:ob-pop .4s cubic-bezier(.3,1.6,.5,1) both}
.ob-card{animation:ob-in .45s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*70ms);transition:transform .2s,box-shadow .2s,border-color .2s}
.ob-card:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(0,0,0,.08);border-color:#2b2b2b!important}
.ob-crown{display:grid;place-items:center;width:64px;height:64px;border-radius:20px;background:linear-gradient(145deg,#555555,#111111);color:#fff;animation:ob-float 3s ease-in-out infinite}
@keyframes ob-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes ob-left{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}
@keyframes ob-pop{from{transform:scale(.4)}to{transform:scale(1)}}
@keyframes ob-pulse{0%,100%{box-shadow:0 0 0 0 rgba(14,165,233,.35)}50%{box-shadow:0 0 0 7px rgba(14,165,233,0)}}
@keyframes ob-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@media (prefers-reduced-motion:reduce){.ob-pane,.ob-left>div,.ob-card,.ob-crown,.ob-dot{animation:none!important}}
@media (max-width:860px){.ob-main{grid-template-columns:1fr}.ob-left{padding:28px 24px;border-right:0;border-bottom:1px solid var(--mantine-color-default-border)}.ob-steps{flex-direction:row;overflow-x:auto;gap:18px}.ob-step{min-width:210px}.ob-right{padding:28px 24px}.ob-top{padding:12px 20px}}
`;

function Shell({ left, children, onSignOut, signingOut, admin }) {
  return (
    <div className="ob-page">
      <style>{css}</style>
      <header className="ob-top">
        <BrandLogo showTagline={false} />
        <Group gap="sm">
          {admin && <div style={{ textAlign: "right", lineHeight: 1.2 }}><Text size="sm" fw={600}>{admin.fullName}</Text><Text size="xs" c="dimmed">{admin.email}</Text></div>}
          <Button variant="default" radius="xl" size="xs" leftSection={<LogOut size={14} />} onClick={onSignOut} loading={signingOut}>Sign out</Button>
        </Group>
      </header>
      <div className="ob-main">
        <aside className="ob-left">{left}</aside>
        <section className="ob-right">{children}</section>
      </div>
    </div>
  );
}

function StepList({ current }) {
  return (
    <ol className="ob-steps">
      {STEPS.map((item, index) => {
        const state = index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li key={item.title} className="ob-step" data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span className="ob-dot">{state === "done" ? <Check size={15} /> : index + 1}</span>
            <div><Text fw={600} size="md">{item.title}</Text><Text size="sm" c="dimmed">{item.hint}</Text></div>
          </li>
        );
      })}
    </ol>
  );
}

function CreateWizard({ admin, onCreated, onSignOut, signingOut, onCancel }) {
  const [createWorkspace] = useCreateWorkspaceMutation();
  const [updateWorkspace] = useUpdateWorkspaceMutation();
  const [step, setStep] = useState(0);
  const [language, setLanguage] = useState("en");
  const [country, setCountry] = useState("IN");
  const [currency, setCurrency] = useState("INR");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const onCountry = (value) => {
    setCountry(value);
    if (value && COUNTRIES[value]) setCurrency(COUNTRIES[value][1]);
  };
  const onName = (value) => {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  };
  const pickFile = (picked) => {
    if (!picked) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(picked.type)) { toast.error("Use a JPG, PNG or WEBP image."); return; }
    if (picked.size > 2 * 1024 * 1024) { toast.error("Image must be 2 MB or smaller."); return; }
    setFile(picked);
  };

  const submit = async () => {
    setBusy(true);
    setServerError("");
    try {
      const result = await createWorkspace({ name: name.trim(), slug, description: description.trim(), language, country, currency }).unwrap();
      const created = result.workspace;
      if (file && created?._id) {
        const body = new FormData();
        body.append("logo", file);
        await updateWorkspace({ workspaceId: created._id, body }).unwrap().catch(() => toast.error("Workspace created, but the logo could not be uploaded. Add it later in workspace settings."));
      }
      if (created?._id) setActiveWorkspaceId(created._id);
      toast.success("Your store is ready.");
      onCreated();
    } catch (error) {
      const message = error?.data?.message || "Unable to create the workspace.";
      setServerError(message);
      if (/slug/i.test(message)) { setErrors({ slug: "That address is taken. Try another." }); setStep(1); }
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (step === 1) {
      const found = {};
      if (!name.trim()) found.name = "Give your store a name.";
      if (!SLUG_RE.test(slug)) found.slug = "Use lowercase letters, numbers and single hyphens.";
      setErrors(found);
      if (Object.keys(found).length) return;
    }
    if (step === 3) { submit(); return; }
    setStep((value) => value + 1);
  };

  const heading = [
    ["Shop preferences", "Let's get started! Tell us about you and your shop."],
    ["Name your store", "Just draft a name now. You can change it any time."],
    ["Make it yours", "A logo and a short intro help customers recognise you. Both are optional."],
    ["Review and launch", "Everything look right? You can edit any of this later in settings."],
  ][step];

  return (
    <Shell admin={admin} onSignOut={onSignOut} signingOut={signingOut} left={<><div><Text size="xl" fw={600}>Set up your store</Text><StepList current={step} /></div></>}>
      <div key={step} className="ob-pane" style={{ display: "contents" }}>
      <Text size="xl" fw={700}>{heading[0]}</Text>
      <Text size="sm" c="dimmed" mb="xl">{heading[1]}</Text>

      <div className="ob-field" style={{ display: "grid", gap: 20 }}>
        {step === 0 && <>
          <Select label="Shop language" description="Used for your admin panel and store pages." data={LANGUAGES} value={language} onChange={(value) => value && setLanguage(value)} rightSection={<ChevronDown size={16} />} allowDeselect={false} size="md" radius="md" />
          <Select label="Country" description="Tell us where your shop is based." data={countryOptions} value={country} onChange={(value) => value && onCountry(value)} searchable rightSection={<ChevronDown size={16} />} allowDeselect={false} size="md" radius="md" />
          <Select label="Currency" description="The currency you'll use to price the items you sell." data={currencyOptions} value={currency} onChange={(value) => value && setCurrency(value)} searchable rightSection={<ChevronDown size={16} />} allowDeselect={false} size="md" radius="md" />
        </>}

        {step === 1 && <>
          <TextInput label="Store name" placeholder="e.g. Urban Threads" size="md" value={name} onChange={(event) => onName(event.currentTarget.value)} error={errors.name} autoFocus />
          <TextInput label="Store address" description="Letters, numbers and hyphens. This is your store's unique address." size="md" leftSection={<Text size="sm" c="dimmed">/</Text>} value={slug} onChange={(event) => { setSlugTouched(true); setSlug(event.currentTarget.value.toLowerCase()); }} error={errors.slug} />
        </>}

        {step === 2 && <>
          <Group gap="md" wrap="nowrap">
            <Avatar src={preview || undefined} size={80} radius="md" color="gray">{createElement(Store, { size: 32 })}</Avatar>
            <div>
              <Text fw={600} size="sm">Store logo</Text>
              <Group gap="xs" mt={6}>
                <FileButton onChange={pickFile} accept="image/png,image/jpeg,image/webp">
                  {(props) => <Button {...props} variant="default" radius="xl" size="xs" leftSection={<ImagePlus size={14} />}>{file ? "Change" : "Upload"}</Button>}
                </FileButton>
                {file && <Button variant="subtle" color="gray" radius="xl" size="xs" onClick={() => setFile(null)}>Remove</Button>}
              </Group>
              <Text size="xs" c="dimmed" mt={6}>JPG, PNG or WEBP, up to 2 MB.</Text>
            </div>
          </Group>
          <Textarea label="About your store" placeholder="Modern everyday fashion for men and women." minRows={3} autosize maxLength={300} size="md" value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
        </>}

        {step === 3 && <>
          <Group wrap="nowrap" gap="md">
            <Avatar src={preview || undefined} size={64} radius="md" color="gray">{createElement(Store, { size: 28 })}</Avatar>
            <div><Text fw={700} size="lg">{name}</Text><Text size="sm" c="dimmed">/{slug}</Text></div>
          </Group>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 24px" }}>
            <Text size="sm" c="dimmed">Language</Text><Text size="sm">{LANGUAGES.find((item) => item.value === language)?.label}</Text>
            <Text size="sm" c="dimmed">Country</Text><Text size="sm">{COUNTRIES[country]?.[0]}</Text>
            <Text size="sm" c="dimmed">Currency</Text><Text size="sm">{CURRENCIES[currency]}</Text>
            {description && <><Text size="sm" c="dimmed">About</Text><Text size="sm">{description}</Text></>}
            <Text size="sm" c="dimmed">Plan</Text><Text size="sm">Free. Upgrade any time from Subscription.</Text>
          </div>
          {serverError && <Alert color="red" variant="light">{serverError}</Alert>}
        </>}
      </div>
      </div>

      <div className="ob-foot">
        {step === 0 && onCancel ? <Button variant="subtle" color="gray" radius="xl" leftSection={<ArrowLeft size={14} />} onClick={onCancel}>Cancel</Button> : <Button variant="subtle" color="gray" radius="xl" disabled={step === 0 || busy} onClick={() => setStep((value) => value - 1)}>Back</Button>}
        <Group gap="sm">
          {step === 2 && <Button variant="subtle" color="gray" radius="xl" onClick={() => setStep(3)}>Skip for now</Button>}
          <Button className="ob-primary" onClick={next} loading={busy} rightSection={step === 3 ? undefined : <ArrowRight size={16} />}>{step === 3 ? "Create my store" : "Save and Continue"}</Button>
        </Group>
      </div>
    </Shell>
  );
}

function ExistingWorkspace({ workspaces, admin, onOpen, onSignOut, signingOut }) {
  return (
    <Shell admin={admin} onSignOut={onSignOut} signingOut={signingOut} left={<div><Text size="xl" fw={600}>Welcome back{admin?.fullName ? `, ${admin.fullName.split(" ")[0]}` : ""}</Text><Text c="dimmed" mt="xs">We found {workspaces.length === 1 ? "the workspace" : "the workspaces"} linked to your account. Select one to connect and carry on managing your store.</Text></div>}>
      <Text size="xl" fw={700}>Your {workspaces.length === 1 ? "workspace" : "workspaces"}</Text>
      <Text size="sm" c="dimmed" mb="xl">Click a store to open its dashboard.</Text>
      <div style={{ display: "grid", gap: 12 }}>
        {workspaces.map((workspace, index) => (
          <UnstyledButton key={workspace._id} className="ob-card" style={{ "--i": index, border: "1.5px solid var(--mantine-color-default-border)", borderRadius: 16, padding: 20 }} onClick={() => onOpen(workspace)} aria-label={`Open workspace ${workspace.name}`}>
            <Group justify="space-between" wrap="nowrap">
              <Group wrap="nowrap" gap="md">
                <Avatar src={logoSrc(workspace.logo) || undefined} size={56} radius="md" color="gray">{createElement(Store, { size: 26 })}</Avatar>
                <div>
                  <Group gap={8}><Text fw={700} size="lg">{workspace.name}</Text>{workspace.status === "suspended" && <Badge color="red" variant="light">Suspended</Badge>}<Badge variant="light" color="sky" size="sm">{workspace.subscription?.planName}</Badge></Group>
                  <Text size="sm" c="dimmed">/{workspace.slug}</Text>
                  {workspace.description && <Text size="sm" c="dimmed" lineClamp={2}>{workspace.description}</Text>}
                </div>
              </Group>
              <ArrowRight size={20} />
            </Group>
          </UnstyledButton>
        ))}
      </div>
    </Shell>
  );
}

function UpgradeNotice({ admin, limit, count, onUpgrade, onBack, onSignOut, signingOut }) {
  return (
    <Shell admin={admin} onSignOut={onSignOut} signingOut={signingOut} left={<div><Text size="xl" fw={600}>Add another store</Text><Text c="dimmed" mt="xs">Run more than one store from the same admin account with a higher subscription.</Text></div>}>
      <div className="ob-pane" style={{ display: "grid", gap: 16, justifyItems: "start" }}>
        <span className="ob-crown">{createElement(Crown, { size: 30 })}</span>
        <Text size="xl" fw={700}>Upgrade to add another workspace</Text>
        <Text size="sm" c="dimmed">Your current plan includes {limit} workspace{limit === 1 ? "" : "s"} and you are using {count}. Growth includes 2, Pro includes 5 and Business includes 10.</Text>
      </div>
      <div className="ob-foot">
        <Button variant="subtle" color="gray" radius="xl" leftSection={<ArrowLeft size={14} />} onClick={onBack}>Back to dashboard</Button>
        <Button className="ob-primary" onClick={onUpgrade} rightSection={<ArrowRight size={16} />}>See plans</Button>
      </div>
    </Shell>
  );
}

export default function WorkspaceOnboarding() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const adding = params.get("new") === "1";
  const dispatch = useDispatch();
  const { currentData, isLoading, isError, refetch } = useGetMyWorkspacesQuery(undefined, { refetchOnMountOrArgChange: true });
  const { currentData: profile } = useGetProfileQuery();
  const [logout, { isLoading: signingOut }] = useLogoutMutation();
  const workspaces = currentData?.workspaces || currentData?.data || [];
  const admin = profile?.data;
  const goToDashboard = () => navigate("/admin", { replace: true });
  const signOut = async () => {
    try { await logout().unwrap(); } catch { /* clear locally regardless */ }
    clearSessionHints();
    dispatch(api.util.resetApiState());
    navigate("/admin/login", { replace: true });
  };

  if (isLoading) {
    return <div className="ob-page" style={{ display: "grid", placeItems: "center" }}><style>{css}</style><Group><Loader size="sm" color="dark" /><Text c="dimmed">Looking for your workspace…</Text></Group></div>;
  }
  if (isError) {
    return <div className="ob-page" style={{ display: "grid", placeItems: "center", padding: 24 }}><Alert color="red" variant="light" title="Could not load your workspaces"><Button size="xs" variant="default" mt="xs" onClick={refetch}>Try again</Button></Alert></div>;
  }
  if (adding && workspaces.length > 0 && !currentData?.canCreate) {
    return <UpgradeNotice admin={admin} limit={currentData?.workspaceLimit || 1} count={workspaces.length} onUpgrade={() => navigate("/admin/billing-upgrade-plan", { replace: true })} onBack={goToDashboard} onSignOut={signOut} signingOut={signingOut} />;
  }
  if (workspaces.length > 0 && !adding) {
    return <ExistingWorkspace workspaces={workspaces} admin={admin} onOpen={(workspace) => { setActiveWorkspaceId(workspace._id); goToDashboard(); }} onSignOut={signOut} signingOut={signingOut} />;
  }
  return <CreateWizard admin={admin} onCreated={goToDashboard} onSignOut={signOut} signingOut={signingOut} onCancel={adding ? goToDashboard : undefined} />;
}
