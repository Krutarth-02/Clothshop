import { useState } from "react";
import { ActionIcon, Loader, Popover, ScrollArea, Text, Tooltip } from "@mantine/core";
import { History, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useDeleteAiConversationMutation, useGetAiConversationsQuery, useLazyGetAiConversationQuery } from "../../redux/auth/aiApi";

const when = (date) => new Date(date).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// History button for an AI assistant: lists the signed-in user's saved conversations; click one to continue it.
// `onOpen(conversation)` gets { _id, messages }; `onDeleted(id)` lets the chat start fresh if the open one was deleted.
export default function AssistantHistory({ assistant, workspaceId, activeId, onOpen, onDeleted, triggerProps = { variant: "default" } }) {
  const [opened, setOpened] = useState(false);
  const args = { assistant, workspaceId };
  const { data, isFetching } = useGetAiConversationsQuery(args, { skip: !opened });
  const [loadConversation, { isFetching: opening }] = useLazyGetAiConversationQuery();
  const [deleteConversation] = useDeleteAiConversationMutation();
  const conversations = data?.data || [];

  const open = async (id) => {
    try {
      const result = await loadConversation(id).unwrap();
      onOpen(result.data);
      setOpened(false);
    } catch { toast.error("Could not open that conversation."); }
  };
  const remove = async (event, id) => {
    event.stopPropagation();
    try { await deleteConversation({ conversationId: id, ...args }).unwrap(); onDeleted?.(id); }
    catch { toast.error("Could not delete that conversation."); }
  };

  return <Popover opened={opened} onChange={setOpened} position="bottom-end" width={300} shadow="md" withinPortal>
    <Popover.Target>
      <Tooltip label="Chat history"><ActionIcon {...triggerProps} size="lg" aria-label="Chat history" onClick={() => setOpened((value) => !value)}><History size={17} /></ActionIcon></Tooltip>
    </Popover.Target>
    <Popover.Dropdown p="xs">
      <Text size="xs" fw={700} c="dimmed" px={6} pb={6}>PAST CONVERSATIONS</Text>
      {isFetching && !conversations.length ? <div style={{ display: "grid", placeItems: "center", padding: 16 }}><Loader size="sm" /></div>
        : !conversations.length ? <Text size="sm" c="dimmed" p="sm">No saved conversations yet. They appear here after you chat.</Text>
        : <ScrollArea.Autosize mah={320}>{conversations.map((item) => <div key={item._id} role="button" tabIndex={0} aria-disabled={opening}
          onClick={() => open(item._id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(item._id); } }}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 8px", borderRadius: 8, cursor: "pointer", background: item._id === activeId ? "var(--mantine-color-sky-0, #f1f1f1)" : undefined }}>
          <div style={{ minWidth: 0, flex: 1 }}><Text size="sm" fw={600} lineClamp={1}>{item.title}</Text><Text size="xs" c="dimmed">{when(item.lastMessageAt)} · {item.messageCount} messages</Text></div>
          <ActionIcon variant="subtle" color="red" size="sm" aria-label={`Delete ${item.title}`} onClick={(event) => remove(event, item._id)}><Trash2 size={14} /></ActionIcon>
        </div>)}</ScrollArea.Autosize>}
    </Popover.Dropdown>
  </Popover>;
}
