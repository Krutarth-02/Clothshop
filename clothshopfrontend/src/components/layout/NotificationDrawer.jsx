import ErrorAlert from "../common/ErrorAlert";
import { useState } from "react";
import {
  Anchor,
  ActionIcon,
  Box,
  Button,
  Group,
  Menu as MantineMenu,
  Paper,
  Skeleton,
  Stack,
  Tabs,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  useComputedColorScheme,
} from "@mantine/core";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Gift,
  MoreHorizontal,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import CommonDrawer from "../common/CommonDrawer";
import {
  useDeleteAllNotificationsMutation,
  useDeleteNotificationMutation,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useRespondToDeliveryMutation,
} from "../../redux/auth/notificationApi";

const relativeTime = (value) => {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Date unavailable";
  const elapsed = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60)
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
};

const groupNotificationsByDate = (notifications) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const groups = [];
  notifications.forEach((notification) => {
    const date = new Date(notification.createdAt);
    const day = new Date(date);
    day.setHours(0, 0, 0, 0);
    const label = !Number.isFinite(day.getTime()) ? "Earlier" : day.getTime() === today.getTime() ? "Today" : day.getTime() === yesterday.getTime() ? "Yesterday" : new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
    let group = groups[groups.length - 1];
    if (!group || group.label !== label) {
      group = { label, items: [] };
      groups.push(group);
    }
    group.items.push(notification);
  });
  return groups;
};

const DeliveryActions = ({ notificationId }) => {
  const [rescheduling, setRescheduling] = useState(false);
  const [respond, { isLoading }] = useRespondToDeliveryMutation();

  const submit = async (payload) => {
    try {
      const result = await respond({ notificationId, ...payload }).unwrap();
      setRescheduling(false);
      toast.success(result.message);
    } catch (error) {
      toast.error(error?.data?.message || "Unable to update your delivery. Try again.");
    }
  };

  const reschedule = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const start = new Date(`${form.get("startAt")}:00+05:30`);
    const end = new Date(`${form.get("endAt")}:00+05:30`);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start <= new Date() || end <= start) {
      toast.error("Choose a future delivery slot that ends after it starts.");
      return;
    }
    void submit({ action: "reschedule", startAt: start.toISOString(), endAt: end.toISOString() });
  };

  if (rescheduling) {
    return (
      <Stack component="form" gap="xs" mt="sm" onSubmit={reschedule}>
        <TextInput name="startAt" type="datetime-local" label="Start time (IST)" size="xs" required disabled={isLoading} />
        <TextInput name="endAt" type="datetime-local" label="End time (IST)" size="xs" required disabled={isLoading} />
        <Group gap="xs">
          <Button type="submit" size="compact-xs" loading={isLoading}>Save slot</Button>
          <Button variant="subtle" size="compact-xs" disabled={isLoading} onClick={() => setRescheduling(false)}>Cancel</Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Group gap="xs" mt="sm">
      <Button size="compact-xs" loading={isLoading} onClick={() => submit({ action: "confirm" })}>
        Yes, I’m available
      </Button>
      <Button size="compact-xs" variant="default" disabled={isLoading} onClick={() => setRescheduling(true)}>
        Reschedule
      </Button>
    </Group>
  );
};

const NotificationDrawer = ({ open, handleClose, signedIn, query }) => {
  const colorScheme = useComputedColorScheme("light");
  const [activeTab, setActiveTab] = useState("all");
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAllRead }] = useMarkAllNotificationsReadMutation();
  const [removeNotification] = useDeleteNotificationMutation();
  const [removeAllNotifications, { isLoading: removingAll }] = useDeleteAllNotificationsMutation();
  const { currentData: data, isLoading, isFetching, error, refetch } = query;
  const notifications = data?.data || [];
  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const filteredNotifications = notifications.filter((notification) =>
    activeTab === "all" ||
    (activeTab === "read" ? notification.isRead : !notification.isRead),
  ).sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
  const notificationGroups = groupNotificationsByDate(filteredNotifications);

  return (
    <CommonDrawer
      open={open}
      handleClose={handleClose}
      title={(
        <Group justify="space-between" wrap="nowrap" style={{ width: "100%" }}>
          <Text fw={600}>Notifications</Text>
          <MantineMenu position="bottom-end" withinPortal>
            <MantineMenu.Target><ActionIcon variant="subtle" color="gray" aria-label="More notification actions"><MoreHorizontal size={18} /></ActionIcon></MantineMenu.Target>
            <MantineMenu.Dropdown>
              <MantineMenu.Item leftSection={<CheckCheck size={15} />} disabled={!unreadCount || markingAllRead} onClick={() => markAllRead().unwrap().then(() => toast.success("All notifications marked as read.")).catch((error) => toast.error(error?.data?.message || "Unable to update notifications."))}>Mark all as read</MantineMenu.Item>
              <MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} disabled={!notifications.length || removingAll} onClick={() => removeAllNotifications().unwrap().then(() => toast.success("All notifications removed.")).catch((error) => toast.error(error?.data?.message || "Unable to remove notifications."))}>Remove all</MantineMenu.Item>
            </MantineMenu.Dropdown>
          </MantineMenu>
        </Group>
      )}
      closeButtonProps={{ "aria-label": "Close notifications", color: "gray", variant: "subtle", size: "sm", icon: <X size={17} /> }}
      width="min(24rem, 100vw)"
    >
      {!signedIn ? (
        <Stack align="center" ta="center" py={40}>
          <ThemeIcon size={56} radius="xl" variant="light" color="gray">
            <Gift size={26} />
          </ThemeIcon>
          <Title order={2} size={24} fw={500}>
            A little something for you.
          </Title>
          <Text size="sm" c="dimmed">
            Sign in to see your personal offers and store updates.
          </Text>
          <Button
            component={Link}
            to="/login"
            color="dark"
            onClick={handleClose}
          >
            Sign in
          </Button>
        </Stack>
      ) : error ? (
        <ErrorAlert title="Notifications could not load" onRetry={refetch}>
          <Text size="sm">Please try again when your connection is available.</Text>
        </ErrorAlert>
      ) : isLoading || (isFetching && !data) ? (
        <Stack aria-label="Loading notifications">
          {[1, 2, 3].map((id) => (
            <Skeleton key={id} h={100} />
          ))}
        </Stack>
      ) : (
        <Tabs value={activeTab} onChange={setActiveTab} style={{ marginInline: "calc(-1 * var(--mantine-spacing-md))" }}>
          <Tabs.List grow style={{ minHeight: 42, flexWrap: "nowrap" }} aria-label="Filter notifications">
            {["all", "read", "unread"].map((tab) => (
              <Tabs.Tab key={tab} value={tab} style={{ minHeight: 42, padding: "10px 14px", fontSize: "var(--mantine-font-size-sm)", fontWeight: 500, lineHeight: 1.4 }}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}{tab === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Panel value={activeTab}>
            <Stack gap="sm" p="sm">
            {notificationGroups.map((group) => <Stack key={group.label} gap="xs">
              <Group gap={6} px={2} mt="xs"><ChevronDown size={13} color="var(--mantine-color-dimmed)" /><Text size="xs" fw={650}>{group.label}</Text></Group>
              {group.items.map((notification) => {
              const Icon =
                notification.type === "offer"
                  ? Gift
                  : ["order", "delivery_reminder"].includes(notification.type)
                    ? ShoppingBag
                    : Bell;
              const unread = !notification.isRead;
              // Notification links must stay within the storefront.
              const rawLink = notification.link || notification.data?.link || "";
              const safeLink = /^\/(?!\/)/.test(rawLink) && !/[\\\s]/.test(rawLink) ? rawLink : "";
              return (
                <Paper
                  component="article"
                  withBorder
                  radius="md"
                  key={notification._id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "9px 9px",
                    borderColor: "var(--mantine-color-default-border)",
                    boxShadow: "0 3px 9px rgba(32, 28, 45, 0.06)",
                    background: unread
                      ? colorScheme === "dark" ? "var(--mantine-color-dark-5)" : "var(--mantine-color-blue-0)"
                      : "var(--mantine-color-body)",
                    cursor: unread ? "pointer" : "default",
                  }}
                  onClick={() => {
                    if (unread) markRead(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to mark notification as read."));
                  }}
                >
                  <Box style={{ flexShrink: 0, paddingTop: 2 }}>
                    <ThemeIcon size={25} radius="xl" variant="light" color={notification.type === "offer" ? "pink" : notification.type === "order" ? "blue" : "teal"}><Icon size={13} strokeWidth={1.8} /></ThemeIcon>
                  </Box>
                  <Box style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                      <Text size="sm" fw={500} lh={1.45}>{notification.title}</Text>
                      <Group gap={2} wrap="nowrap" onClick={(event) => event.stopPropagation()}><MantineMenu position="bottom-end" withinPortal>
                        <MantineMenu.Target><ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Actions for ${notification.title}`}><MoreHorizontal size={17} /></ActionIcon></MantineMenu.Target>
                        <MantineMenu.Dropdown>
                          <MantineMenu.Item leftSection={<Check size={15} />} disabled={!unread} onClick={() => markRead(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to mark notification as read."))}>Mark as read</MantineMenu.Item>
                          <MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} onClick={() => removeNotification(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to remove notification."))}>Remove</MantineMenu.Item>
                        </MantineMenu.Dropdown>
                      </MantineMenu><ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Remove ${notification.title}`} onClick={() => removeNotification(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to remove notification."))}><X size={16} /></ActionIcon></Group>
                    </Group>
                    <Text size="xs" c="dimmed" mt={3}>
                      {unread && (
                        <Text
                          component="span"
                          fw={600}
                          c="var(--mantine-color-text)"
                          size="xs"
                        >
                          New ·{" "}
                        </Text>
                      )}
                      <time
                        dateTime={notification.createdAt}
                        title={new Date(notification.createdAt).toLocaleString(
                          "en-IN",
                        )}
                      >
                        {relativeTime(notification.createdAt)}
                      </time>
                    </Text>
                    {notification.message && (
                      <Text
                        size="xs"
                        c="dimmed"
                        mt={4}
                        lh={1.4}
                        style={{ whiteSpace: "pre-line" }}
                      >
                        {notification.message}
                      </Text>
                    )}
                    {notification.canRespond && <DeliveryActions notificationId={notification._id} />}
                    {safeLink && (
                      <Anchor
                        component={Link}
                        to={safeLink}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (unread) markRead(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to mark notification as read."));
                          handleClose();
                        }}
                        size="xs"
                        mt={7}
                        display="block"
                      >
                        {notification.linkLabel || "View details"}
                      </Anchor>
                    )}
                  </Box>
                </Paper>
              );
              })}
            </Stack>)}
            {filteredNotifications.length === 0 && (
              <Stack align="center" ta="center" py={48}>
                <ThemeIcon size={56} radius="xl" variant="light" color="gray">
                  <Bell size={25} />
                </ThemeIcon>
                <Title order={2} size={24} fw={500}>
                  {activeTab === "all" ? "You're all caught up." : `No ${activeTab} notifications.`}
                </Title>
                <Text size="sm" c="dimmed">
                  {activeTab === "all" ? "Your offers and store updates will appear here." : `Your ${activeTab} notifications will appear here.`}
                </Text>
              </Stack>
            )}
            </Stack>
          </Tabs.Panel>
        </Tabs>
      )}
    </CommonDrawer>
  );
};

export default NotificationDrawer;
