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
  Gift,
  MoreHorizontal,
  ShoppingBag,
  Trash2,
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
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60)
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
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
  );

  return (
    <CommonDrawer
      open={open}
      handleClose={handleClose}
      title={(
        <Group justify="space-between" wrap="nowrap" style={{ width: "100%" }}>
          <Text fw={600}>Your notifications</Text>
          <MantineMenu position="bottom-end" withinPortal>
            <MantineMenu.Target><ActionIcon variant="subtle" color="gray" aria-label="Notification actions"><MoreHorizontal size={19} /></ActionIcon></MantineMenu.Target>
            <MantineMenu.Dropdown>
              <MantineMenu.Item leftSection={<CheckCheck size={15} />} disabled={!unreadCount || markingAllRead} onClick={() => markAllRead().unwrap().then(() => toast.success("All notifications marked as read.")).catch((error) => toast.error(error?.data?.message || "Unable to update notifications."))}>Mark all as read</MantineMenu.Item>
              <MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} disabled={!notifications.length || removingAll} onClick={() => removeAllNotifications().unwrap().then(() => toast.success("All notifications removed.")).catch((error) => toast.error(error?.data?.message || "Unable to remove notifications."))}>Remove all</MantineMenu.Item>
            </MantineMenu.Dropdown>
          </MantineMenu>
        </Group>
      )}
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
          <Tabs.List grow style={{ minHeight: 46, flexWrap: "nowrap" }} aria-label="Filter notifications">
            {["all", "read", "unread"].map((tab) => (
              <Tabs.Tab key={tab} value={tab} style={{ minHeight: 46, padding: "12px 16px", fontSize: "var(--mantine-font-size-sm)", fontWeight: 500, lineHeight: 1.4 }}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Panel value={activeTab}>
            <Stack gap="sm" p="sm">
            {filteredNotifications.map((notification) => {
              const Icon =
                notification.type === "offer"
                  ? Gift
                  : ["order", "delivery_reminder"].includes(notification.type)
                    ? ShoppingBag
                    : Bell;
              const unread = !notification.isRead;
              // Notification links must stay within the storefront.
              const safeLink =
                /^\/(?!\/)/.test(notification.link || "") &&
                !/[\\\s]/.test(notification.link);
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
                    padding: "14px 12px",
                    boxShadow: "0 5px 14px rgba(32, 28, 45, 0.07)",
                    background: unread
                      ? colorScheme === "dark" ? "var(--mantine-color-dark-5)" : "var(--mantine-color-blue-0)"
                      : "var(--mantine-color-body)",
                  }}
                >
                  <Box style={{ flexShrink: 0, paddingTop: 3 }}>
                    <Icon size={22} strokeWidth={1.8} />
                  </Box>
                  <Box style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                      <Text size="sm" fw={500} lh={1.45}>{notification.title}</Text>
                      <MantineMenu position="bottom-end" withinPortal>
                        <MantineMenu.Target><ActionIcon size="sm" variant="subtle" color="gray" aria-label={`Actions for ${notification.title}`}><MoreHorizontal size={17} /></ActionIcon></MantineMenu.Target>
                        <MantineMenu.Dropdown>
                          <MantineMenu.Item leftSection={<Check size={15} />} disabled={!unread} onClick={() => markRead(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to mark notification as read."))}>Mark as read</MantineMenu.Item>
                          <MantineMenu.Item color="red" leftSection={<Trash2 size={15} />} onClick={() => removeNotification(notification._id).unwrap().catch((error) => toast.error(error?.data?.message || "Unable to remove notification."))}>Remove</MantineMenu.Item>
                        </MantineMenu.Dropdown>
                      </MantineMenu>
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
                        mt={7}
                        lh={1.6}
                        style={{ whiteSpace: "pre-line" }}
                      >
                        {notification.message}
                      </Text>
                    )}
                    {notification.canRespond && <DeliveryActions notificationId={notification._id} />}
                    {safeLink && (
                      <Anchor
                        component={Link}
                        to={notification.link}
                        onClick={handleClose}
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
