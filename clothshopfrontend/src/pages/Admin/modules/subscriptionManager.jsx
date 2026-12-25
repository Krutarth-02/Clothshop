import { useState } from "react";
import { Alert, Badge, Button, Group, Modal, Select, Stack, Text, TextInput } from "@mantine/core";
import { CalendarClock, CreditCard, Sparkles, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";
import ErrorAlert from "../../../components/common/ErrorAlert";
import LoadingState from "../../../components/common/Loader";
import { useGetPlatformWorkspacesQuery, useUpdatePlatformWorkspaceSubscriptionMutation } from "../../../redux/auth/superAdminApi";
import { dateText } from "./helpers";
import { plans } from "./pricingData";
import { DataTable, Empty, ModuleHeader, StatGrid } from "./ui";

const DAY = 24 * 60 * 60 * 1000;
// Extends from the current expiry while the plan is still active, otherwise from today.
const extendedExpiry = (sub, days) => new Date((sub.status === "active" ? new Date(sub.expiresAt).getTime() : Date.now()) + days * DAY).toISOString();
const planOptions = plans.map((plan) => ({ value: plan.id, label: plan.name }));
const durations = [
  { value: "none", label: "No expiry" }, { value: "30", label: "30 days from today" }, { value: "90", label: "90 days from today" },
  { value: "365", label: "1 year from today" }, { value: "custom", label: "Pick a date…" }, { value: "expired", label: "Expire now (test the lock)" },
];

const StatusBadge = ({ sub }) => sub.legacy
  ? <Badge variant="light" color="gray">Legacy (full access)</Badge>
  : sub.status === "expired" ? <Badge variant="light" color="red">{sub.locked ? "Expired · locked" : "Expired"}</Badge>
  : sub.daysLeft !== null && sub.daysLeft <= 7 ? <Badge variant="light" color="yellow">Ends in {sub.daysLeft}d</Badge>
  : <Badge variant="light" color="teal">Active</Badge>;

function ManageModal({ workspace, onClose, onSaved }) {
  const sub = workspace?.subscription;
  const [plan, setPlan] = useState(sub && !sub.legacy ? sub.plan : "free");
  const [duration, setDuration] = useState(sub?.expiresAt && !sub.legacy ? "custom" : "none");
  const [date, setDate] = useState(sub?.expiresAt && !sub.legacy ? new Date(sub.expiresAt).toISOString().slice(0, 10) : "");
  const [cycle, setCycle] = useState(sub?.billingCycle || "monthly");
  const [save, { isLoading }] = useUpdatePlatformWorkspaceSubscriptionMutation();
  if (!workspace) return null;
  const submit = async () => {
    const body = { workspaceId: workspace._id, plan, billingCycle: plan === "free" ? undefined : cycle };
    if (duration === "expired") body.expiresAt = new Date(Date.now() - DAY).toISOString();
    else if (duration === "custom") { if (!date) { toast.error("Pick an expiry date."); return; } body.expiresAt = new Date(`${date}T23:59:59`).toISOString(); }
    else if (duration !== "none") body.durationDays = Number(duration);
    try { await save(body).unwrap(); toast.success(`${workspace.name} is now on ${plans.find((p) => p.id === plan).name}.`); onSaved(); onClose(); }
    catch (error) { toast.error(error?.data?.message || "Could not change the plan."); }
  };
  return (
    <Modal opened onClose={onClose} title={`Manage plan · ${workspace.name}`} centered radius="lg">
      <Stack gap="md">
        <Text size="sm" c="dimmed">Currently: <b>{sub?.planName}</b>{sub?.legacy ? " (set up before plans existed)" : ""} · {sub?.expiresAt ? `expires ${dateText(sub.expiresAt)}` : "no expiry"}</Text>
        <Select label="Plan" data={planOptions} value={plan} onChange={setPlan} allowDeselect={false} />
        <Select label="Plan period" data={durations} value={duration} onChange={setDuration} allowDeselect={false} description="When the plan ends, paid plans fall back to Free features and an expired Free plan locks the store." />
        {duration === "custom" && <TextInput label="Expires on" type="date" value={date} onChange={(event) => setDate(event.currentTarget.value)} />}
        {plan !== "free" && <Select label="Billing cycle" data={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }]} value={cycle} onChange={setCycle} allowDeselect={false} />}
        <Group justify="flex-end"><Button variant="default" onClick={onClose}>Cancel</Button><Button loading={isLoading} onClick={submit}>Save plan</Button></Group>
      </Stack>
    </Modal>
  );
}

function useStores() {
  const query = useGetPlatformWorkspacesQuery({ page: 1, limit: 100, status: "" });
  return { query, rows: query.currentData?.data || [] };
}
const columnsFor = (onManage, extra = []) => [
  { key: "name", label: "Store", value: (w) => w.name, sortable: true, render: (w) => <div><Text size="sm" fw={600}>{w.name}</Text><Text size="xs" c="dimmed">{w.owner?.email || w.slug}</Text></div> },
  { key: "plan", label: "Plan", value: (w) => w.subscription.planName, sortable: true, render: (w) => <Text size="sm" fw={600}>{w.subscription.planName}{w.subscription.status === "expired" && w.subscription.effectivePlanName !== w.subscription.planName ? <Text span size="xs" c="dimmed"> → {w.subscription.effectivePlanName || "locked"}</Text> : null}</Text> },
  { key: "status", label: "Status", value: (w) => (w.subscription.legacy ? "legacy" : w.subscription.status), render: (w) => <StatusBadge sub={w.subscription} /> },
  { key: "expires", label: "Expires", value: (w) => w.subscription.expiresAt || "", sortable: true, render: (w) => (w.subscription.expiresAt ? dateText(w.subscription.expiresAt) : "Never") },
  ...extra,
  { key: "manage", label: "", value: () => "", render: (w) => <Button size="xs" variant="light" onClick={() => onManage(w)}>Manage plan</Button> },
];

export function SubscriptionsManager() {
  const { query, rows } = useStores();
  const [managing, setManaging] = useState(null);
  if (query.isLoading) return <LoadingState label="Loading stores" />;
  if (query.isError) return <ErrorAlert title="Stores could not load" onRetry={query.refetch} />;
  const count = (test) => rows.filter((w) => test(w.subscription)).length;
  return <>
    <ModuleHeader eyebrow="Subscription Management" title="Subscriptions" subtitle="Every store's plan. Switch a plan and its features unlock or lock straight away." />
    <StatGrid stats={[
      { label: "Stores", value: rows.length, tone: "blue", icon: CreditCard },
      { label: "Free", value: count((s) => !s.legacy && s.plan === "free"), tone: "sage", icon: Sparkles },
      { label: "Paid plans", value: count((s) => !s.legacy && s.plan !== "free"), tone: "peach", icon: CreditCard },
      { label: "Expired", value: count((s) => s.status === "expired"), tone: "rose", icon: TriangleAlert },
    ]} />
    <Alert color="blue" variant="light" mb="md">New stores start on Free. Stores created before plans existed show as <b>Legacy</b> and keep full access until you assign them a plan.</Alert>
    <DataTable exportName="subscriptions" searchPlaceholder="Search stores or owners" rows={rows} columns={columnsFor(setManaging)} minWidth={760} />
    <ManageModal key={managing?._id || "none"} workspace={managing} onClose={() => setManaging(null)} onSaved={() => query.refetch()} />
  </>;
}

export function RenewalsManager() {
  const { query, rows } = useStores();
  const [managing, setManaging] = useState(null);
  const [extend] = useUpdatePlatformWorkspaceSubscriptionMutation();
  if (query.isLoading) return <LoadingState label="Loading stores" />;
  if (query.isError) return <ErrorAlert title="Stores could not load" onRetry={query.refetch} />;
  const due = rows.filter((w) => w.subscription.expiresAt && (w.subscription.status === "expired" || w.subscription.daysLeft <= 30));
  const renew = async (workspace, days) => {
    const sub = workspace.subscription;
    try { await extend({ workspaceId: workspace._id, plan: sub.plan, billingCycle: sub.billingCycle || undefined, expiresAt: extendedExpiry(sub, days) }).unwrap(); toast.success(`${workspace.name} extended by ${days} days.`); query.refetch(); }
    catch (error) { toast.error(error?.data?.message || "Could not extend this plan."); }
  };
  return <>
    <ModuleHeader eyebrow="Subscription Management" title="Renewals" subtitle="Plans that are expired or end within 30 days." />
    <StatGrid stats={[{ label: "Need attention", value: due.length, tone: "peach", icon: CalendarClock }, { label: "Expired", value: due.filter((w) => w.subscription.status === "expired").length, tone: "rose", icon: TriangleAlert }, { label: "Ending soon", value: due.filter((w) => w.subscription.status === "active").length, tone: "blue", icon: CalendarClock }]} />
    <DataTable exportName="renewals" searchPlaceholder="Search stores" rows={due} minWidth={840} empty={<Empty title="No renewals due" detail="No plan is expired or ending in the next 30 days." />}
      columns={columnsFor(setManaging, [{ key: "extend", label: "Quick renew", value: () => "", render: (w) => <Group gap={6} wrap="nowrap"><Button size="compact-xs" variant="default" onClick={() => renew(w, 30)}>+30 days</Button><Button size="compact-xs" variant="default" onClick={() => renew(w, 365)}>+1 year</Button></Group> }])} />
    <ManageModal key={managing?._id || "none"} workspace={managing} onClose={() => setManaging(null)} onSaved={() => query.refetch()} />
  </>;
}

// Super admin "Plans": who is on which plan (read-only). Switching plans happens under Subscriptions.
const planFilters = [{ value: "paid", label: "Paid plans" }, { value: "all", label: "All stores" }, ...plans.map((plan) => ({ value: plan.id, label: plan.name }))];

export function PlanSubscribers() {
  const { query, rows } = useStores();
  const [filter, setFilter] = useState("paid");
  if (query.isLoading) return <LoadingState label="Loading subscribers" />;
  if (query.isError) return <ErrorAlert title="Subscribers could not load" onRetry={query.refetch} />;
  const planOf = (w) => w.subscription.plan;
  const counted = rows.filter((w) => !w.subscription.legacy);
  const shown = rows.filter((w) => filter === "all" || (filter === "paid" ? !w.subscription.legacy && planOf(w) !== "free" : !w.subscription.legacy && planOf(w) === filter));
  return <>
    <ModuleHeader eyebrow="Subscription Management" title="Plans" subtitle="Stores that have bought one of our plans." />
    <StatGrid stats={plans.map((plan, index) => ({ label: plan.name, value: counted.filter((w) => planOf(w) === plan.id).length, note: plan.monthly ? `${counted.filter((w) => planOf(w) === plan.id && w.subscription.status === "active").length} active` : "Free stores", tone: ["sage", "blue", "peach", "rose"][index], icon: index === 0 ? Sparkles : CreditCard }))} />
    <DataTable exportName="plan-subscribers" searchPlaceholder="Search stores or owners" minWidth={860} rows={shown}
      toolbar={<Select aria-label="Filter by plan" data={planFilters} value={filter} onChange={(value) => value && setFilter(value)} allowDeselect={false} w={160} size="sm" />}
      empty={<Empty title="No stores on this plan yet" detail="Stores appear here once they are on a plan. New stores start on Free; change a plan under Subscriptions." />}
      columns={[
        { key: "name", label: "Store", value: (w) => w.name, sortable: true, render: (w) => <div><Text size="sm" fw={600}>{w.name}</Text><Text size="xs" c="dimmed">{w.slug}</Text></div> },
        { key: "owner", label: "Owner", value: (w) => w.owner?.fullName || w.owner?.email || "—", render: (w) => <div><Text size="sm">{w.owner?.fullName || "—"}</Text><Text size="xs" c="dimmed">{w.owner?.email}</Text></div> },
        { key: "plan", label: "Plan", value: (w) => w.subscription.planName, sortable: true, render: (w) => <Badge variant="light" color={planOf(w) === "free" ? "gray" : "sky"}>{w.subscription.planName}</Badge> },
        { key: "cycle", label: "Billing", value: (w) => (planOf(w) === "free" ? "Free" : w.subscription.billingCycle || "—"), render: (w) => <Text size="sm" tt="capitalize">{planOf(w) === "free" ? "Free" : w.subscription.billingCycle || "—"}</Text> },
        { key: "started", label: "Started", value: (w) => w.subscription.startedAt || "", sortable: true, render: (w) => dateText(w.subscription.startedAt) },
        { key: "expires", label: "Expires", value: (w) => w.subscription.expiresAt || "", sortable: true, render: (w) => (w.subscription.expiresAt ? dateText(w.subscription.expiresAt) : "Never") },
        { key: "status", label: "Status", value: (w) => (w.subscription.legacy ? "legacy" : w.subscription.status), render: (w) => <StatusBadge sub={w.subscription} /> },
      ]} />
  </>;
}
