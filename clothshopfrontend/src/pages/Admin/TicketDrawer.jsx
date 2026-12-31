import { useEffect, useMemo, useState } from "react";
import { ActionIcon, Badge, Button, Drawer, FileButton, Group, Select, Stack, Tabs, Text, TextInput, Textarea } from "@mantine/core";
import { ImagePlus, LifeBuoy, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";
import { useCreateSupportTicketMutation, useGetMySupportTicketsQuery } from "../../redux/auth/supportApi";

// What kind of query this is. `value` matches the backend's SupportTicket categories.
const CATEGORIES = [
  { value: "ui_fix", label: "UI fix / design issue" },
  { value: "bug", label: "Bug — something isn't working" },
  { value: "orders", label: "Orders" },
  { value: "payments", label: "Payments" },
  { value: "delivery", label: "Delivery" },
  { value: "products", label: "Products & inventory" },
  { value: "account", label: "Account & plan" },
  { value: "feature_request", label: "Feature request" },
  { value: "other", label: "Other" },
];
const categoryLabel = (value) => CATEGORIES.find((item) => item.value === value)?.label || value;
const STATUS_COLOR = { open: "blue", in_progress: "yellow", resolved: "teal", closed: "gray" };
const MAX_FILES = 3;
const MAX_BYTES = 5 * 1024 * 1024;
const imageSrc = (path) => (/^https?:/i.test(path) ? path : `${apiBaseUrl.replace(/\/api\/?$/, "")}${path}`);

// "Raise a ticket" icon button for the top bar (same size as the theme switch). The drawer lets the admin pick the kind
// of query, describe it and attach screenshots (to show a UI fix or a bug), then lists the tickets they have raised.
export default function TicketDrawer({ storeName }) {
  const [opened, setOpened] = useState(false);
  const [tab, setTab] = useState("new");
  const [category, setCategory] = useState("ui_fix");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [files, setFiles] = useState([]);
  const [createTicket, { isLoading: sending }] = useCreateSupportTicketMutation();
  const { data: mine, isFetching } = useGetMySupportTicketsQuery(undefined, { skip: !opened || tab !== "mine" });
  const tickets = mine?.data || [];

  const previews = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files]);
  useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews]);

  const addFiles = (picked) => {
    const list = Array.isArray(picked) ? picked : picked ? [picked] : [];
    const tooBig = list.filter((file) => file.size > MAX_BYTES);
    if (tooBig.length) toast.error("Each picture must be 5 MB or smaller.");
    const next = [...files, ...list.filter((file) => file.size <= MAX_BYTES)];
    if (next.length > MAX_FILES) toast.error(`You can attach up to ${MAX_FILES} pictures.`);
    setFiles(next.slice(0, MAX_FILES));
  };

  const subjectOk = subject.trim().length >= 4;
  const detailsLeft = Math.max(0, 10 - details.trim().length);
  const ready = subjectOk && detailsLeft === 0;
  const missing = !subjectOk ? "Add a subject (at least 4 characters)." : detailsLeft ? `Describe the problem — ${detailsLeft} more character${detailsLeft === 1 ? "" : "s"} needed.` : "";
  const submit = async () => {
    const body = new FormData();
    body.append("category", category);
    body.append("subject", subject.trim());
    body.append("details", details.trim());
    body.append("pageUrl", `${window.location.pathname}${window.location.search}`);
    files.forEach((file) => body.append("screenshots", file));
    try {
      const result = await createTicket(body).unwrap();
      toast.success(result.message || "Ticket raised.");
      setSubject(""); setDetails(""); setFiles([]); setCategory("ui_fix"); setTab("mine");
    } catch (error) {
      toast.error(error?.data?.message || "Could not raise the ticket. Try again.");
    }
  };

  return <>
    <ActionIcon variant="default" aria-label="Raise a ticket" title="Raise a ticket" onClick={() => setOpened(true)}><LifeBuoy size={17} /></ActionIcon>
    <Drawer opened={opened} onClose={() => setOpened(false)} position="right" size="md" title={<Text fw={700}>Raise a ticket</Text>}>
      <Tabs value={tab} onChange={setTab}>
        <Tabs.List mb="md"><Tabs.Tab value="new">New ticket</Tabs.Tab><Tabs.Tab value="mine">My tickets</Tabs.Tab></Tabs.List>

        <Tabs.Panel value="new"><Stack gap="md">
          <Text size="sm" c="dimmed">{storeName ? `${storeName}: ` : ""}tell us what you need. Add pictures to show a UI fix or a bug.</Text>
          <Select label="What kind of query is this?" data={CATEGORIES} value={category} onChange={setCategory} allowDeselect={false} />
          <TextInput label="Subject" placeholder="Short summary (at least 4 characters)" value={subject} onChange={(event) => setSubject(event.currentTarget.value)} maxLength={140} />
          <Textarea label="What happened?" description="At least 10 characters. Include order numbers or the steps to reproduce it." value={details} onChange={(event) => setDetails(event.currentTarget.value)} autosize minRows={5} maxRows={12} maxLength={5000} />
          <div>
            <Text size="sm" fw={600} mb={6}>Pictures <Text span size="xs" c="dimmed" fw={400}>(optional, up to {MAX_FILES}, JPG/PNG/WEBP)</Text></Text>
            <Group gap="sm">
              {previews.map(({ file, url }, index) => <div key={url} style={{ position: "relative", width: 84, height: 84 }}>
                <img src={url} alt={file.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10, border: "1px solid #e8e8e8" }} />
                <ActionIcon size="xs" radius="xl" color="red" variant="filled" aria-label={`Remove ${file.name}`} style={{ position: "absolute", top: -6, right: -6 }} onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}><X size={12} /></ActionIcon>
              </div>)}
              {files.length < MAX_FILES && <FileButton onChange={addFiles} accept="image/png,image/jpeg,image/webp" multiple>
                {(props) => <Button {...props} variant="default" style={{ width: 84, height: 84, padding: 0 }} aria-label="Add pictures"><Stack gap={2} align="center"><ImagePlus size={22} /><Text size="xs">Add</Text></Stack></Button>}
              </FileButton>}
            </Group>
          </div>
          <Button leftSection={<Send size={15} />} disabled={!ready} loading={sending} onClick={submit}>Submit ticket</Button>
          {missing && (subject || details) && <Text size="xs" c="orange.8">{missing}</Text>}
          <div style={{ height: 56 }} aria-hidden="true" />
        </Stack></Tabs.Panel>

        <Tabs.Panel value="mine"><Stack gap="sm">
          {isFetching && !tickets.length && <Text size="sm" c="dimmed">Loading your tickets…</Text>}
          {!isFetching && !tickets.length && <Text size="sm" c="dimmed">You haven't raised any tickets yet.</Text>}
          {tickets.map((ticket) => <div key={ticket._id} style={{ padding: 12, border: "1px solid #e8e8e8", borderRadius: 12 }}>
            <Group justify="space-between" wrap="nowrap" gap="xs"><Text size="sm" fw={650} lineClamp={1}>{ticket.subject}</Text><Badge variant="light" color={STATUS_COLOR[ticket.status] || "gray"} size="sm">{String(ticket.status).replace("_", " ")}</Badge></Group>
            <Text size="xs" c="dimmed" mt={2}>{ticket.ticketNumber} · {categoryLabel(ticket.category)} · {new Date(ticket.createdAt).toLocaleDateString("en-IN")}</Text>
            {ticket.screenshots?.length > 0 && <Group gap={6} mt={8}>{ticket.screenshots.map((path) => <a key={path} href={imageSrc(path)} target="_blank" rel="noreferrer"><img src={imageSrc(path)} alt="Attached screenshot" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 8, border: "1px solid #e8e8e8" }} /></a>)}</Group>}
          </div>)}
        </Stack></Tabs.Panel>
      </Tabs>
    </Drawer>
  </>;
}
