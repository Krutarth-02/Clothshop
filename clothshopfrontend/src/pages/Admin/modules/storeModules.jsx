import { useState } from "react";
import { Accordion, Alert, Anchor, Button, FileButton, Group, Image, Select, SimpleGrid, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { Boxes, CircleDollarSign, Copy, Mail, Package, Store } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { apiBaseUrl } from "../../../redux/api/baseQueryWithAuth";
import { useUpdateWorkspaceMutation } from "../../../redux/auth/workspaceApi";
import { dateText, money, titleCase, useWorkspaceData } from "./helpers";
import { ModuleBoundary, ModuleHeader, Panel, StatGrid } from "./ui";

const logoUrl = (logo) => (!logo ? "" : /^(https?:|data:|blob:)/i.test(logo) ? logo : `${apiBaseUrl.replace(/\/api\/?$/, "")}${logo.startsWith("/") ? "" : "/"}${logo}`);

export function StoreOverview({ workspace }) {
  const data = useWorkspaceData(workspace, ["products", "orders"]);
  const revenue = data.orders.filter((o) => o.orderStatus !== "cancelled").reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  return <ModuleBoundary data={data}>
    <ModuleHeader eyebrow="Store Management" title="Store Overview" subtitle="Your store at a glance." actions={<Button component={Link} to="/admin/m/store-store-profile" variant="light">Edit profile</Button>} />
    <StatGrid stats={[{ label: "Products", value: data.productsTotal ?? data.products.length, tone: "blue", icon: Boxes }, { label: "Orders", value: data.ordersTotal ?? data.orders.length, tone: "sage", icon: Package }, { label: "Revenue", value: money(revenue), note: "Latest 100 orders, excl. cancelled", tone: "peach", icon: CircleDollarSign }, { label: "Status", value: titleCase(workspace.status || "active"), tone: "rose", icon: Store }]} />
    <Panel title={workspace.name} subtitle={workspace.description || "No description yet."}>
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <div><Text size="xs" c="dimmed">Store address</Text><Text size="sm" fw={600}>{workspace.slug || "—"}</Text></div>
        <div><Text size="xs" c="dimmed">Created</Text><Text size="sm" fw={600}>{dateText(workspace.createdAt)}</Text></div>
        <div><Text size="xs" c="dimmed">Status</Text><Text size="sm" fw={600}>{titleCase(workspace.status || "active")}</Text></div>
      </SimpleGrid>
    </Panel>
  </ModuleBoundary>;
}

export function StoreProfile({ workspace, title = "Store Profile", subtitle = "Your store name, address and description.", eyebrow = "Store Management" }) {
  const [name, setName] = useState(workspace.name || "");
  const [slug, setSlug] = useState(workspace.slug || "");
  const [description, setDescription] = useState(workspace.description || "");
  const [update, { isLoading }] = useUpdateWorkspaceMutation();
  const dirty = name !== (workspace.name || "") || slug !== (workspace.slug || "") || description !== (workspace.description || "");
  const slugOk = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
  const save = async (event) => {
    event.preventDefault();
    try { await update({ workspaceId: workspace._id, body: { name: name.trim(), slug: slug.trim(), description: description.trim() } }).unwrap(); toast.success("Store details saved."); }
    catch (error) { toast.error(error?.data?.message || "Could not save your store details."); }
  };
  return <>
    <ModuleHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
    <Panel title="Details"><form onSubmit={save}><Stack gap="md" maw={560}>
      <TextInput label="Store name" value={name} onChange={(e) => setName(e.currentTarget.value)} required error={!name.trim() ? "Store name is required" : null} />
      <TextInput label="Store address" description="Lowercase letters, numbers and hyphens only." value={slug} onChange={(e) => setSlug(e.currentTarget.value.toLowerCase())} required error={slug && !slugOk ? "Use lowercase letters, numbers and hyphens" : null} />
      <Textarea label="Description" value={description} onChange={(e) => setDescription(e.currentTarget.value)} autosize minRows={3} maxRows={8} />
      <Group><Button type="submit" loading={isLoading} disabled={!dirty || !name.trim() || !slugOk}>Save changes</Button>{dirty && <Button variant="default" onClick={() => { setName(workspace.name || ""); setSlug(workspace.slug || ""); setDescription(workspace.description || ""); }}>Reset</Button>}</Group>
    </Stack></form></Panel>
  </>;
}
export const BusinessInformation = ({ workspace }) => <StoreProfile workspace={workspace} title="Business Information" subtitle="The business details shown for your store." eyebrow="Settings" />;
export const GeneralSettings = ({ workspace }) => <StoreProfile workspace={workspace} title="General Settings" subtitle="Core settings for your store." eyebrow="Settings" />;

export function StoreBranding({ workspace }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [update, { isLoading }] = useUpdateWorkspaceMutation();
  const choose = (next) => { if (preview) URL.revokeObjectURL(preview); setFile(next); setPreview(next ? URL.createObjectURL(next) : ""); };
  const save = async () => {
    const body = new FormData(); body.append("logo", file);
    try { await update({ workspaceId: workspace._id, body }).unwrap(); toast.success("Logo updated."); choose(null); }
    catch (error) { toast.error(error?.data?.message || "Could not upload the logo."); }
  };
  const current = preview || logoUrl(workspace.logo);
  return <>
    <ModuleHeader eyebrow="Store Management" title="Store Branding" subtitle="Your store logo, shown in the admin panel." />
    <Panel title="Logo" subtitle="PNG, JPG or WebP up to 5 MB.">
      <Group align="flex-start" gap="xl" wrap="wrap">
        <div style={{ width: 120, height: 120, borderRadius: 16, border: "1px solid var(--mantine-color-default-border)", display: "grid", placeItems: "center", overflow: "hidden", background: "#fff" }}>{current ? <Image src={current} alt={`${workspace.name} logo`} w="100%" h="100%" fit="contain" /> : <Store size={34} aria-hidden="true" />}</div>
        <Stack gap="sm"><Group><FileButton onChange={choose} accept="image/png,image/jpeg,image/webp">{(props) => <Button variant="default" {...props}>Choose image</Button>}</FileButton>{file && <Button loading={isLoading} onClick={save}>Upload logo</Button>}{file && <Button variant="subtle" onClick={() => choose(null)}>Cancel</Button>}</Group>{file ? <Text size="xs" c="dimmed">{file.name} · {(file.size / 1024).toFixed(0)} KB</Text> : <Text size="xs" c="dimmed">No new image selected.</Text>}</Stack>
      </Group>
    </Panel>
  </>;
}

// ---- Help & Support (static guidance + email hand-off; no backend needed) ----
const faqs = [
  ["How do I add a product?", "Open Product Management → All Products and press Add product, or use Add New Product in the menu. To add many at once, use Product Import / Export and upload a CSV."],
  ["How do I update an order's status?", "Open Order Management → All Orders and change the status in the Fulfillment column. Orders move pending → confirmed → processing → shipped → delivered. A delivery is created when an order is confirmed."],
  ["How do I assign a delivery rider?", "On the Orders page, use the Assign rider dropdown on a confirmed order. Only riders who are online and not already on a delivery can be chosen. You can also assign from Delivery Management → Delivery Requests. The rider is notified instantly."],
  ["How do I add delivery staff?", "Go to Delivery Management → Own Delivery Staff and add a rider with a name, email, phone and password. They sign in at /delivery-boy."],
  ["How do I find low or empty stock?", "Inventory Management → Low Stock Products and Out of Stock list them, and you can restock right from the table. Inventory Alerts shows the same warnings."],
  ["How do I export my data?", "Analytics & Reports → Export Reports downloads orders, products, customers, payments, reviews and deliveries as CSV. Most tables also have an Export CSV button."],
  ["Why do some menu items say SOON?", "Those modules are planned but not built yet. Items without the SOON tag work today."],
];
export function HelpCenter() {
  return <>
    <ModuleHeader eyebrow="Help & Support" title="Help Center" subtitle="Quick answers to common questions about this admin panel." />
    <Panel><Accordion variant="separated" radius="md">{faqs.map(([q, a]) => <Accordion.Item key={q} value={q}><Accordion.Control>{q}</Accordion.Control><Accordion.Panel><Text size="sm" lh={1.7}>{a}</Text></Accordion.Panel></Accordion.Item>)}</Accordion></Panel>
  </>;
}

const guide = [
  ["Orders & delivery", "/admin/orders", "Review orders, filter by status, change status and assign riders."],
  ["Products & stock", "/admin/products", "Create and edit products, manage categories, track inventory."],
  ["Customers", "/admin/customers", "See who buys from you; deeper views live under Customer Management."],
  ["Payments", "/admin/payments", "Collected, pending and refunded payments, plus COD management."],
  ["Delivery staff", "/admin/delivery", "Riders, deliveries, charges, performance and payouts."],
  ["AI Assistant", "/admin/assistant", "Ask questions about orders, revenue and stock. It is read-only and never changes data."],
];
export function Documentation() {
  return <>
    <ModuleHeader eyebrow="Help & Support" title="Documentation" subtitle="A map of the admin panel and what each area is for." />
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">{guide.map(([title, to, text]) => <Panel key={title} title={title}><Text size="sm" c="dimmed" mb="sm">{text}</Text><Button component={Link} to={to} size="xs" variant="light">Open</Button></Panel>)}</SimpleGrid>
  </>;
}

const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL;
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail || "");
export function ContactSupport() {
  return <>
    <ModuleHeader eyebrow="Help & Support" title="Contact Support" subtitle="Reach the team that runs this platform." />
    <Panel>{validEmail
      ? <Stack gap="sm"><Text size="sm">Email us and include your store name and what you were doing.</Text><Group><Button component="a" href={`mailto:${supportEmail}`} leftSection={<Mail size={15} />}>{supportEmail}</Button><Button variant="default" leftSection={<Copy size={15} />} onClick={() => navigator.clipboard?.writeText(supportEmail).then(() => toast.success("Email copied."))}>Copy address</Button></Group></Stack>
      : <Alert color="yellow" variant="light" title="Support email not configured">Set <code>VITE_SUPPORT_EMAIL</code> in the frontend environment to show your support address here.</Alert>}
      <Text size="xs" c="dimmed" mt="md">Prefer to write it up first? Use <Anchor component={Link} to="/admin/m/help-raise-a-ticket" size="xs">Raise a Ticket</Anchor>.</Text></Panel>
  </>;
}

export function RaiseTicket({ workspace }) {
  const [category, setCategory] = useState("Orders");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const body = `Store: ${workspace.name}\nCategory: ${category}\n\n${details}`;
  const ready = subject.trim().length >= 4 && details.trim().length >= 10;
  const copy = () => navigator.clipboard?.writeText(`Subject: ${subject}\n\n${body}`).then(() => toast.success("Ticket text copied."), () => toast.error("Could not copy."));
  return <>
    <ModuleHeader eyebrow="Help & Support" title="Raise a Ticket" subtitle="Describe the problem and we'll open an email to support with it filled in." />
    <Panel><Stack gap="md" maw={560}>
      <Select label="Category" data={["Orders", "Products", "Delivery", "Payments", "Account", "Other"]} value={category} onChange={setCategory} allowDeselect={false} />
      <TextInput label="Subject" value={subject} onChange={(e) => setSubject(e.currentTarget.value)} />
      <Textarea label="What happened?" value={details} onChange={(e) => setDetails(e.currentTarget.value)} autosize minRows={5} maxRows={12} description="Include order numbers or steps to reproduce." />
      <Group>{validEmail && <Button component="a" href={`mailto:${supportEmail}?subject=${encodeURIComponent(`[${category}] ${subject}`)}&body=${encodeURIComponent(body)}`} disabled={!ready} leftSection={<Mail size={15} />}>Open email</Button>}<Button variant={validEmail ? "default" : "filled"} disabled={!ready} leftSection={<Copy size={15} />} onClick={copy}>Copy ticket text</Button></Group>
      {!validEmail && <Text size="xs" c="dimmed">No support email is configured, so copy the text and send it to your platform administrator.</Text>}
    </Stack></Panel>
  </>;
}
