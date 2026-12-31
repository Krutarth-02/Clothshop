import { createElement, useState } from "react";
import { ActionIcon, Alert, Badge, Button, Drawer, Group, Modal, SegmentedControl, Select, Text, Textarea, Tooltip } from "@mantine/core";
import { Check, Clock, Copy, Mail, MailPlus, RefreshCw, ShieldCheck, Trash2, UserCheck, UsersRound } from "lucide-react";
import toast from "react-hot-toast";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, StatGrid } from "./ui";
import { dateText } from "./helpers";
import { useT } from "../../../i18n/i18n";
import { useGetTeamQuery, useInviteMemberMutation, useRemoveMemberMutation, useResendInviteMutation, useUpdateMemberRoleMutation } from "../../../redux/auth/teamApi";

const ROLE_INFO = {
  manager: { label: "Manager", detail: "Runs the store day to day: products, orders, customers and delivery." },
  staff: { label: "Staff", detail: "Handles products, stock and orders." },
  support: { label: "Support", detail: "Answers customers: orders, reviews and support tickets." },
  viewer: { label: "Viewer", detail: "Can look at the store but cannot change anything." },
};
const roleOptions = (t) => Object.entries(ROLE_INFO).map(([value, item]) => ({ value, label: t(item.label) }));
const statusColor = { active: "green", invited: "yellow" };

const css = `
.team-row-in{animation:team-in .35s ease both}
.team-result{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;animation:team-in .35s ease both;animation-delay:calc(var(--i)*60ms)}
.team-role-card{padding:14px;border:1px solid #e5e7eb;border-radius:12px;background:#fff}
@keyframes team-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.team-row-in,.team-result{animation:none}}
`;

const copy = async (text, t) => {
  try { await navigator.clipboard.writeText(text); toast.success(t("Invite link copied.")); }
  catch { toast.error(t("Copy failed. Select the link and copy it by hand.")); }
};

// ---------- Team Overview ----------
export function TeamOverview({ workspace }) {
  const t = useT();
  const [inviteOpen, setInviteOpen] = useState(false);
  const query = useGetTeamQuery(workspace._id);
  const members = query.data?.data || [];
  const limit = query.data?.limit ?? 0;
  const active = members.filter((item) => item.status === "active").length;
  const pending = members.filter((item) => item.status === "invited").length;
  return <ModuleBoundary data={{ loading: query.isLoading, error: query.isError, refetch: query.refetch }}>
    <style>{css}</style>
    <ModuleHeader eyebrow="Team & Staff Management" title="Team Overview" subtitle="Invite the people who help you run this store." actions={<Button radius="xl" color="dark" leftSection={createElement(MailPlus, { size: 15 })} onClick={() => setInviteOpen(true)}>{t("Invite members")}</Button>} />
    <StatGrid stats={[
      { label: "Team members", value: `${members.length} / ${limit}`, note: "Included in your plan", tone: "peach", icon: UsersRound },
      { label: "Active", value: active, note: "Have joined", tone: "sage", icon: UserCheck },
      { label: "Pending invites", value: pending, note: "Waiting to accept", tone: "blue", icon: Clock },
      { label: "Seats left", value: Math.max(0, limit - members.length), note: "Before you need to upgrade", tone: "rose", icon: ShieldCheck },
    ]} />
    <Panel title={t("Recent activity")}>
      {members.length === 0 ? <Empty title={t("No team members yet")} detail={t("Invite someone with their email address to get started.")} /> : (
        <div style={{ display: "grid", gap: 8 }}>
          {members.slice(0, 6).map((member) => (
            <div className="team-result" key={member._id}>
              {createElement(Mail, { size: 16 })}
              <div style={{ flex: 1, minWidth: 0 }}><Text size="sm" fw={600} truncate>{member.fullName || member.email}</Text><Text size="xs" c="dimmed" truncate>{member.email} · {t(ROLE_INFO[member.role]?.label || member.role)}</Text></div>
              <Badge variant="light" color={statusColor[member.status]} size="sm">{member.expired ? t("Expired") : t(member.status === "active" ? "Active" : "Invited")}</Badge>
            </div>
          ))}
        </div>
      )}
    </Panel>
    <InviteModal workspace={workspace} opened={inviteOpen} onClose={() => setInviteOpen(false)} />
  </ModuleBoundary>;
}

// ---------- Invite form (opens in a window from Team Overview and All Staff) ----------
function InviteForm({ workspace }) {
  const t = useT();
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState("staff");
  const [results, setResults] = useState([]);
  const [invite, { isLoading }] = useInviteMemberMutation();
  const query = useGetTeamQuery(workspace._id);
  const limit = query.data?.limit ?? 0;
  const used = query.data?.data?.length ?? 0;

  const submit = async (event) => {
    event.preventDefault();
    const list = [...new Set(emails.split(/[\s,;]+/).map((item) => item.trim().toLowerCase()).filter(Boolean))];
    if (!list.length) { toast.error(t("Type at least one email address.")); return; }
    const outcome = [];
    for (const email of list) {
      try {
        const response = await invite({ workspaceId: workspace._id, email, role }).unwrap();
        outcome.push({ email, ok: true, link: response.inviteLink, emailed: response.emailed });
      } catch (error) {
        outcome.push({ email, ok: false, message: error?.data?.message || "Could not invite this person." });
      }
    }
    setResults(outcome);
    const sent = outcome.filter((item) => item.ok).length;
    if (sent) { toast.success(t("{n} invitation(s) created", { n: sent })); setEmails(""); }
  };

  return <>
    <Group justify="space-between" mb="sm"><Text fw={700}>{t("Who do you want to invite?")}</Text><Badge variant="light" color="dark">{used} / {limit} {t("seats used")}</Badge></Group>
    <Text size="sm" c="dimmed" mb="md">{t("Write their email addresses. Each person gets an email with a link to join your team.")}</Text>
    <div>
      <form onSubmit={submit} style={{ display: "grid", gap: 16, maxWidth: 640 }}>
        <Textarea label={t("Email addresses")} description={t("One or many. Separate them with a comma, a space or a new line.")} placeholder={"priya@example.com, rahul@example.com"} minRows={3} autosize size="md" value={emails} onChange={(event) => setEmails(event.currentTarget.value)} />
        <Select label={t("Role")} description={t(ROLE_INFO[role].detail)} data={roleOptions(t)} value={role} onChange={(value) => value && setRole(value)} allowDeselect={false} size="md" />
        <Group><Button type="submit" radius="xl" color="dark" loading={isLoading} leftSection={createElement(MailPlus, { size: 16 })}>{t("Send invitations")}</Button></Group>
      </form>
    </div>
    {results.length > 0 && <div style={{ marginTop: 20 }}><Text fw={700} mb="sm">{t("Results")}</Text>
      <div style={{ display: "grid", gap: 8 }}>
        {results.map((item, index) => (
          <div className="team-result" key={item.email} style={{ "--i": index }}>
            {item.ok ? createElement(Check, { size: 16, color: "#16a34a" }) : createElement(Trash2, { size: 16, color: "#dc2626" })}
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text size="sm" fw={600} truncate>{item.email}</Text>
              <Text size="xs" c={item.ok ? "dimmed" : "red"}>{item.ok ? (item.emailed ? t("Email sent.") : t("Invitation created, but the email could not be sent. Copy the link and share it yourself.")) : item.message}</Text>
            </div>
            {item.ok && <Button size="xs" variant="default" radius="xl" leftSection={createElement(Copy, { size: 13 })} onClick={() => copy(item.link, t)}>{t("Copy link")}</Button>}
          </div>
        ))}
      </div>
    </div>}
  </>;
}

function InviteModal({ workspace, opened, onClose }) {
  const t = useT();
  return <Modal opened={opened} onClose={onClose} centered radius="lg" size="lg" title={t("Invite members")}><InviteForm workspace={workspace} /></Modal>;
}

// ---------- All Staff ----------
export function AllStaff({ workspace }) {
  const t = useT();
  const [inviteOpen, setInviteOpen] = useState(false);
  const query = useGetTeamQuery(workspace._id);
  const [resend] = useResendInviteMutation();
  const [updateRole] = useUpdateMemberRoleMutation();
  const [remove] = useRemoveMemberMutation();
  const members = query.data?.data || [];
  const [pending, setPending] = useState(null);
  const [editing, setEditing] = useState(null);

  const onResend = async (member) => {
    try {
      const response = await resend({ workspaceId: workspace._id, memberId: member._id }).unwrap();
      if (response.emailed) toast.success(t("Invitation sent again."));
      else { await copy(response.inviteLink, t); }
    } catch (error) { toast.error(error?.data?.message || "Could not resend the invitation."); }
  };
  const onRole = async (member, value) => {
    if (!value || value === member.role) return;
    try { await updateRole({ workspaceId: workspace._id, memberId: member._id, role: value }).unwrap(); toast.success(t("Role updated.")); }
    catch (error) { toast.error(error?.data?.message || "Could not change the role."); }
  };
  const confirmRemove = async () => {
    const member = pending;
    setPending(null);
    try { await remove({ workspaceId: workspace._id, memberId: member._id }).unwrap(); toast.success(t("Removed.")); }
    catch (error) { toast.error(error?.data?.message || "Could not remove this person."); }
  };

  return <ModuleBoundary data={{ loading: query.isLoading, error: query.isError, refetch: query.refetch }}>
    <style>{css}</style>
    <ModuleHeader eyebrow="Team & Staff Management" title="All Staff" subtitle="Everyone you have invited, and what they can do." actions={<Button radius="xl" color="dark" leftSection={createElement(MailPlus, { size: 15 })} onClick={() => setInviteOpen(true)}>{t("Invite members")}</Button>} />
    <DataTable exportName="team" searchPlaceholder={t("Search team")} rows={members} empty={<Empty title={t("No team members yet")} detail={t("Invite someone with their email address to get started.")} />} columns={[
      { key: "person", label: t("Person"), value: (m) => `${m.fullName} ${m.email}`, sortable: true, render: (m) => <div><Text size="sm" fw={600}>{m.fullName || m.email}</Text>{m.fullName && <Text size="xs" c="dimmed">{m.email}</Text>}</div> },
      { key: "role", label: t("Role"), value: (m) => m.role, sortable: true, render: (m) => <Select size="xs" w={130} data={roleOptions(t)} value={m.role} onChange={(value) => onRole(m, value)} allowDeselect={false} aria-label={t("Role")} /> },
      { key: "status", label: t("Status"), value: (m) => m.status, sortable: true, render: (m) => <Badge variant="light" color={m.expired ? "red" : statusColor[m.status]} size="sm">{m.expired ? t("Expired") : t(m.status === "active" ? "Active" : "Invited")}</Badge> },
      { key: "date", label: t("Invited"), value: (m) => m.invitedAt, sortable: true, render: (m) => dateText(m.invitedAt) },
      { key: "actions", label: "", render: (m) => <Group gap={4} justify="flex-end" wrap="nowrap">
        <Tooltip label={t("Permissions")}><ActionIcon variant="subtle" color="dark" onClick={() => setEditing(m._id)} aria-label={t("Permissions")}>{createElement(ShieldCheck, { size: 16 })}</ActionIcon></Tooltip>
        {m.status === "invited" && <Tooltip label={t("Send the invitation again")}><ActionIcon variant="subtle" color="dark" onClick={() => onResend(m)} aria-label={t("Resend")}>{createElement(RefreshCw, { size: 16 })}</ActionIcon></Tooltip>}
        <Tooltip label={m.status === "active" ? t("Remove") : t("Cancel invitation")}><ActionIcon variant="subtle" color="red" onClick={() => setPending(m)} aria-label={t("Remove")}>{createElement(Trash2, { size: 16 })}</ActionIcon></Tooltip>
      </Group> },
    ]} />
    <Modal opened={Boolean(pending)} onClose={() => setPending(null)} centered radius="lg" title={pending?.status === "active" ? t("Remove team member?") : t("Cancel invitation?")}>
      <Text size="sm" mb="lg">{pending?.email}</Text>
      <Group justify="flex-end"><Button variant="default" radius="xl" onClick={() => setPending(null)}>{t("Keep")}</Button><Button color="red" radius="xl" onClick={confirmRemove}>{pending?.status === "active" ? t("Remove") : t("Cancel invitation")}</Button></Group>
    </Modal>
    <Drawer opened={Boolean(editing)} onClose={() => setEditing(null)} position="right" size="md" title={<Text fw={700}>{t("Permissions")}</Text>}>
      {editing && members.find((item) => item._id === editing) && <PermissionsDrawer key={editing} workspace={workspace} member={members.find((item) => item._id === editing)} onClose={() => setEditing(null)} />}
    </Drawer>
    <InviteModal workspace={workspace} opened={inviteOpen} onClose={() => setInviteOpen(false)} />
  </ModuleBoundary>;
}

// ---------- Permissions (opened from All Staff) ----------
const AREAS = [["products", "Products & stock"], ["orders", "Orders"], ["customers", "Customers"], ["delivery", "Delivery"], ["support", "Reviews & support"], ["settings", "Settings & billing"]];

function PermissionsDrawer({ workspace, member, onClose }) {
  const t = useT();
  const [update, { isLoading }] = useUpdateMemberRoleMutation();
  const [role, setRole] = useState(member.role);
  const [permissions, setPermissions] = useState(member.permissions);
  const levels = [{ value: "none", label: t("No access") }, { value: "view", label: t("View") }, { value: "edit", label: t("Edit") }];

  const call = async (body, message) => {
    try {
      const response = await update({ workspaceId: workspace._id, memberId: member._id, ...body }).unwrap();
      setRole(response.data.role);
      setPermissions(response.data.permissions);
      toast.success(t(message));
      return true;
    } catch (error) { toast.error(error?.data?.message || "Could not save the permissions."); return false; }
  };
  const changeRole = async (value) => { if (value && value !== role) await call({ role: value }, "Role updated."); };
  const save = async () => { if (await call({ permissions }, "Permissions saved.")) onClose(); };
  const reset = () => call({ permissions: null }, "Back to the role defaults.");

  return <>
    <Text size="sm" c="dimmed" mb="md">{member.fullName ? `${member.fullName} · ` : ""}{member.email}</Text>
    <Select label={t("Role")} description={t(ROLE_INFO[role].detail)} data={roleOptions(t)} value={role} onChange={changeRole} allowDeselect={false} mb="lg" />
    <Text fw={700} mb="xs">{t("What can this person do?")}</Text>
    <div style={{ display: "grid", gap: 10 }}>
      {AREAS.map(([key, label]) => (
        <div key={key} style={{ display: "grid", gap: 6, padding: 12, border: "1px solid #e5e7eb", borderRadius: 12 }}>
          <Text size="sm" fw={600}>{t(label)}</Text>
          <SegmentedControl fullWidth size="xs" color="dark" data={levels} value={permissions[key]} onChange={(value) => setPermissions((current) => ({ ...current, [key]: value }))} aria-label={t(label)} />
        </div>
      ))}
    </div>
    <Alert mt="md" variant="light" color="gray">{t("Team members can accept their invitation and create their account now. Signing in to this admin panel with these permissions is being rolled out, so for now roles show what each person is meant to do.")}</Alert>
    <Group justify="space-between" mt="lg">
      <Button variant="subtle" color="gray" radius="xl" onClick={reset} disabled={isLoading || !member.customPermissions}>{t("Reset to role defaults")}</Button>
      <Button color="dark" radius="xl" loading={isLoading} onClick={save}>{t("Save permissions")}</Button>
    </Group>
  </>;
}
