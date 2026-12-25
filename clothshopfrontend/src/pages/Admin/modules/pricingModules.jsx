import { useState } from "react";
import { Alert, Badge, Button, Group, List, Modal, Paper, SegmentedControl, SimpleGrid, Stack, Table, Text, ThemeIcon } from "@mantine/core";
import { Check, Coins, Copy, Lock, Mail, Minus, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useGetWorkspaceCategoriesQuery } from "../../../redux/auth/categoryApi";
import { useGetMyWorkspacesQuery } from "../../../redux/auth/workspaceApi";
import { productOptions } from "../../../components/product/productOptions";
import { dateText } from "./helpers";
import { aiRows, creditRules, extraLimitRows, featureRows, formatLimit, inr, limitRows, plans, PRICING_NOTE, priceFor, topups, yearlySaving } from "./pricingData";
import { ModuleHeader, Panel, StatGrid } from "./ui";
import { FEATURE_INFO } from "../../../utils/plans";
import { useWorkspaceData } from "./helpers";

const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL;
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail || "");

const Mark = ({ value }) => {
  if (value === true) return <Check size={17} color="var(--mantine-color-teal-6)" aria-label="Included" />;
  if (value === false) return <Minus size={16} color="var(--mantine-color-dimmed)" aria-label="Not included" />;
  return <Text size="sm" fw={500}>{value}</Text>;
};

function CompareTable({ title, rows, firstColumn }) {
  return (
    <Panel title={title}>
      <Table.ScrollContainer minWidth={620}>
        <Table verticalSpacing="sm" highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>{firstColumn}</Table.Th>{plans.map((plan) => <Table.Th key={plan.id} ta="center">{plan.name}</Table.Th>)}</Table.Tr></Table.Thead>
          <Table.Tbody>{rows.map(([label, values]) => <Table.Tr key={label}><Table.Td><Text size="sm">{label}</Text></Table.Td>{values.map((value, index) => <Table.Td key={plans[index].id} ta="center"><Group justify="center"><Mark value={value} /></Group></Table.Td>)}</Table.Tr>)}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Panel>
  );
}

function PlanRequest({ plan, cycle, workspace, onClose }) {
  if (!plan) return null;
  const price = priceFor(plan, cycle);
  const body = price.free ? `Store: ${workspace?.name || "—"}\nPlan: Free\n\nPlease put my store on the Free plan.` : `Store: ${workspace?.name || "—"}\nPlan: ${plan.name} (${cycle})\nPrice: ${inr(price.perMonth)} / month equivalent — ${price.billed}\n\nPlease activate this plan for my store.`;
  const copy = () => navigator.clipboard?.writeText(body).then(() => toast.success("Request copied."), () => toast.error("Could not copy."));
  return (
    <Modal opened onClose={onClose} title={`Request the ${plan.name} plan`} centered radius="lg">
      <Stack gap="md">
        <Alert color="blue" variant="light" title="Online checkout isn't connected yet">Plans can't be bought inside the panel right now. Send this request and the platform team will activate it for your store.</Alert>
        <Paper withBorder radius="md" p="sm"><Text size="sm" fw={600}>{plan.name} · {price.free ? "₹0" : `${inr(price.perMonth)} / month`}</Text><Text size="xs" c="dimmed">{price.free ? "No payment needed" : `${price.billed} · excluding taxes`}</Text></Paper>
        <Group justify="flex-end">
          <Button variant="default" leftSection={<Copy size={15} />} onClick={copy}>Copy request</Button>
          {validEmail && <Button component="a" href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Plan request: ${plan.name}`)}&body=${encodeURIComponent(body)}`} leftSection={<Mail size={15} />}>Email request</Button>}
        </Group>
      </Stack>
    </Modal>
  );
}

// Plan cards with the Monthly / Yearly switch. `workspace` is only passed in the admin panel, which enables the Choose buttons.
export function PricingPlans({ workspace, eyebrow = "Subscription & Billing", title = "Choose your plan", subtitle = "Flexible plans for ecommerce businesses of every size." }) {
  const [cycle, setCycle] = useState("monthly");
  const [chosen, setChosen] = useState(null);
  const current = workspace?.subscription;
  return <>
    <ModuleHeader eyebrow={eyebrow} title={title} subtitle={subtitle} actions={
      <SegmentedControl value={cycle} onChange={setCycle} data={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: `Yearly · Save ${yearlySaving}%` }]} aria-label="Billing period" />
    } />
    <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing="md" mb="md">
      {plans.map((plan) => {
        const price = priceFor(plan, cycle);
        const popular = plan.badge === "Most popular";
        const isCurrent = Boolean(current && !current.legacy && current.plan === plan.id);
        const isActiveCurrent = isCurrent && current.status === "active";
        return (
          <Paper key={plan.id} withBorder radius="lg" p="lg" className="admin-panel" style={{ display: "flex", flexDirection: "column", borderColor: popular ? "#0ea5e9" : undefined, borderWidth: popular ? 2 : undefined }}>
            <Group justify="space-between" mb={4}><Text fw={700} size="lg">{plan.name}</Text>{isCurrent ? <Badge color={current.status === "active" ? "teal" : "red"} size="sm">{current.status === "active" ? "Current plan" : "Expired"}</Badge> : plan.badge && <Badge variant={popular ? "filled" : "light"} color="sky" size="sm">{plan.badge}</Badge>}</Group>
            <Group gap={6} align="baseline"><Text fw={800} fz={32} lh={1.1} style={{ letterSpacing: "-.03em" }}>{inr(price.perMonth)}</Text><Text size="sm" c="dimmed">{price.free ? "free forever" : "/ month equivalent"}</Text></Group>
            <Text size="xs" c="dimmed" mb="md">{price.billed}</Text>
            <SimpleGrid cols={2} spacing="xs" mb="md">
              {limitRows.map(([key, label]) => <div key={key}><Text size="xs" c="dimmed">{label}</Text><Text size="sm" fw={600}>{formatLimit(key, plan.limits[key])}</Text></div>)}
            </SimpleGrid>
            <Text size="xs" fw={700} c="dimmed" mb={6} style={{ letterSpacing: ".08em" }}>INCLUDED FEATURES</Text>
            <List spacing={6} size="sm" center icon={<ThemeIcon size={18} radius="xl" color="sky" variant="light"><Check size={11} /></ThemeIcon>} mb="lg" style={{ flex: 1 }}>
              {plan.features.map((feature) => <List.Item key={feature}>{feature}</List.Item>)}
            </List>
            {workspace && <Button fullWidth variant={popular ? "filled" : "light"} disabled={isActiveCurrent} onClick={() => setChosen(plan)}>{isActiveCurrent ? "Your current plan" : isCurrent ? `Renew ${plan.name}` : price.free ? "Start with Free" : `Choose ${plan.name}`}</Button>}
          </Paper>
        );
      })}
    </SimpleGrid>
    <Text size="xs" c="dimmed" mb="md">{PRICING_NOTE}</Text>
    <PlanRequest plan={chosen} cycle={cycle} workspace={workspace} onClose={() => setChosen(null)} />
  </>;
}

export function PlanDetails({ eyebrow = "Subscription & Billing" }) {
  return <>
    <ModuleHeader eyebrow={eyebrow} title="Plan Details" subtitle="Every feature, AI capability and limit, side by side." />
    <CompareTable title="Complete feature comparison" rows={featureRows} firstColumn="Features" />
    <CompareTable title="AI features" rows={aiRows} firstColumn="AI functionality" />
    <CompareTable title="Resource limits" rows={extraLimitRows} firstColumn="Resource" />
    <Text size="xs" c="dimmed" mb="md">* Unlimited categories are subject to fair use. {PRICING_NOTE}</Text>
  </>;
}

export function CreditTopups({ eyebrow = "Subscription & Billing", title = "AI Credit Balance" }) {
  return <>
    <ModuleHeader eyebrow={eyebrow} title={title} subtitle="Out of included credits? Top up any time." />
    <Alert color="blue" variant="light" mb="md" title="Live credit balance isn't connected yet">Credits used and remaining will appear here once usage tracking exists in the backend. The packs and rules below are the proposed model.</Alert>
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md" mb="md">
      {topups.map((pack) => <Paper key={pack.credits} withBorder radius="lg" p="lg" className="admin-panel">
        <Group gap={8} mb={6}><Coins size={18} aria-hidden="true" /><Text fw={700} size="lg">{pack.credits.toLocaleString("en-IN")} credits</Text></Group>
        <Text size="xs" c="dimmed">One-time purchase</Text>
        <Text fw={800} fz={28} style={{ letterSpacing: "-.02em" }}>{inr(pack.price)}</Text>
        <Text size="xs" c="dimmed">{inr(Math.round((pack.price / pack.credits) * 1000))} per 1,000 credits</Text>
      </Paper>)}
    </SimpleGrid>
    <Panel title="How credits work"><List spacing={6} size="sm" icon={<ThemeIcon size={18} radius="xl" color="sky" variant="light"><Sparkles size={11} /></ThemeIcon>}>{creditRules.map((rule) => <List.Item key={rule}>{rule}</List.Item>)}</List></Panel>
    <Text size="xs" c="dimmed">{PRICING_NOTE}</Text>
  </>;
}

// Measures what the store uses today (real counts) against each plan's limits and suggests the smallest plan that fits.
function useUsage(workspace) {
  const data = useWorkspaceData(workspace, ["products", "orders"]);
  const workspaces = useGetMyWorkspacesQuery();
  const categories = useGetWorkspaceCategoriesQuery(workspace?._id, { skip: !workspace?._id });
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const variants = data.products.reduce((sum, p) => sum + Math.max(1, productOptions(p.color).length) * Math.max(1, productOptions(p.size).length), 0);
  const usage = {
    products: data.productsTotal ?? data.products.length,
    workspaces: workspaces.currentData?.workspaces?.length ?? workspaces.currentData?.data?.length ?? 1,
    categories: categories.currentData?.data?.length ?? 0,
    variants,
    orders: data.orders.filter((o) => Date.parse(o.createdAt) >= monthStart.getTime()).length,
  };
  return { usage, loading: data.loading || workspaces.isLoading || categories.isLoading };
}
const limitOf = (plan, key) => ({ products: plan.limits.products, workspaces: plan.limits.workspaces, orders: plan.limits.orders, categories: Number([20, 100, 500, Infinity][plans.indexOf(plan)]), variants: [500, 5000, 25000, 100000][plans.indexOf(plan)] })[key];
const usageRows = [["products", "Products"], ["variants", "Product variants"], ["categories", "Categories"], ["workspaces", "Workspaces"], ["orders", "Orders this month"]];

export function WorkspaceLimits({ workspace }) {
  const { usage, loading } = useUsage(workspace);
  const fit = plans.find((plan) => usageRows.every(([key]) => usage[key] <= limitOf(plan, key)));
  return <>
    <ModuleHeader eyebrow="Subscription & Billing" title="Workspace Limits" subtitle="What your store uses today, compared with each plan's limits." />
    <StatGrid stats={[{ label: "Best-fit plan", value: loading ? "…" : fit?.name || "Business+", note: "Smallest plan covering today's usage", tone: "blue", icon: Sparkles }, { label: "Products", value: usage.products, tone: "sage", icon: Check }, { label: "Workspaces", value: usage.workspaces, tone: "peach", icon: Check }]} />
    <Panel title="Usage vs plan limits" subtitle="Counts come from your live store data (orders: this calendar month, latest 100; variants: first 50 products).">
      <Table.ScrollContainer minWidth={640}><Table verticalSpacing="sm">
        <Table.Thead><Table.Tr><Table.Th>Resource</Table.Th><Table.Th ta="right">Your usage</Table.Th>{plans.map((plan) => <Table.Th key={plan.id} ta="right">{plan.name}</Table.Th>)}</Table.Tr></Table.Thead>
        <Table.Tbody>{usageRows.map(([key, label]) => <Table.Tr key={key}><Table.Td>{label}</Table.Td><Table.Td ta="right"><Text size="sm" fw={700}>{usage[key].toLocaleString("en-IN")}</Text></Table.Td>{plans.map((plan) => { const limit = limitOf(plan, key); const over = usage[key] > limit; return <Table.Td key={plan.id} ta="right"><Text size="sm" c={over ? "red" : undefined} fw={over ? 700 : 400}>{Number.isFinite(limit) ? limit.toLocaleString("en-IN") : "Unlimited"}</Text></Table.Td>; })}</Table.Tr>)}</Table.Tbody>
      </Table></Table.ScrollContainer>
      <Text size="xs" c="dimmed" mt="sm">Red means that plan's limit is lower than your current usage.</Text>
    </Panel>
  </>;
}

export function CurrentPlan({ workspace }) {
  const sub = workspace.subscription;
  const { usage, loading } = useUsage(workspace);
  const fit = plans.find((plan) => usageRows.every(([key]) => usage[key] <= limitOf(plan, key)));
  if (!sub) return <><ModuleHeader eyebrow="Subscription & Billing" title="Current Plan" subtitle="Your subscription status." /><Alert color="yellow" variant="light">Plan details are unavailable right now.</Alert></>;
  const expired = sub.status === "expired";
  const locked = Object.entries(FEATURE_INFO).filter(([key]) => !sub.features.includes(key));
  return <>
    <ModuleHeader eyebrow="Subscription & Billing" title="Current Plan" subtitle={`The plan running ${workspace.name}.`} />
    {expired && <Alert color="red" variant="light" mb="md" title={sub.locked ? "Your plan has expired and your store is locked" : `Your ${sub.planName} plan has expired`}>{sub.locked ? "Renew or choose a plan to unlock your store again." : "You're now on Free features. Renew to unlock your plan's features again."}</Alert>}
    <StatGrid stats={[
      { label: "Plan", value: sub.planName, note: sub.legacy ? "Full access (set up before plans)" : sub.effectivePlanName && sub.effectivePlanName !== sub.planName ? `Running as ${sub.effectivePlanName}` : "Active plan", tone: "blue", icon: Sparkles },
      { label: "Status", value: expired ? "Expired" : "Active", note: sub.billingCycle ? `Billed ${sub.billingCycle}` : "No billing cycle", tone: expired ? "rose" : "sage", icon: Check },
      { label: "Started", value: dateText(sub.startedAt), tone: "peach", icon: Check },
      { label: "Renews / expires", value: sub.expiresAt ? dateText(sub.expiresAt) : "Never", note: sub.daysLeft !== null ? `${sub.daysLeft} day${sub.daysLeft === 1 ? "" : "s"} left` : sub.expiresAt ? "Ended" : "No expiry", tone: "rose", icon: Check },
    ]} />
    <Panel title="What your plan includes" subtitle="Limits that apply to this store right now.">
      {sub.limits ? <SimpleGrid cols={{ base: 2, sm: 3, lg: 6 }} spacing="md">{limitRows.map(([key, label]) => <div key={key}><Text size="xs" c="dimmed">{label}</Text><Text fw={700}>{formatLimit(key, sub.limits[key])}</Text></div>)}</SimpleGrid> : <Text size="sm" c="dimmed">No limits apply while the store is locked.</Text>}
    </Panel>
    {locked.length > 0 && <Panel title="Locked on your plan" subtitle="Upgrade to unlock these."><Group gap="xs">{locked.map(([key, info]) => <Badge key={key} variant="light" color="gray" size="lg" leftSection={<Lock size={12} />}>{info.label} · {info.plan}+</Badge>)}</Group></Panel>}
    <Group mb="md"><Button component={Link} to="/admin/m/billing-upgrade-plan">{expired ? "Renew or choose a plan" : "See plans"}</Button><Button component={Link} to="/admin/m/billing-workspace-limits" variant="default">Check my usage</Button></Group>
    {!loading && fit && <Text size="xs" c="dimmed">Based on today's usage, your store would fit the {fit.name} plan.</Text>}
  </>;
}

// Super admin versions: the same catalogue, reference only (no Choose buttons).
export const CreditPlans = () => <CreditTopups eyebrow="AI Credit Management" title="Credit Plans" />;
