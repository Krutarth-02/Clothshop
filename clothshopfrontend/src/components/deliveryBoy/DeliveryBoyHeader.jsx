import { ActionIcon, Avatar, Badge, Group, Indicator, Switch, Text } from "@mantine/core";
import { Bell, Moon, Sun } from "lucide-react";
import { notifications } from "@mantine/notifications";
import useBellRing from "../../hooks/useBellRing";
import { useUpdateAvailabilityMutation } from "../../features/deliveryBoy/deliveryBoyApi";

// Right-hand actions of the rider top bar (availability, theme, notifications, account).
const DeliveryBoyHeader = ({ profile, colorScheme, toggleColorScheme, unreadCount = 0, notificationsReady = false, onOpenNotifications }) => {
  const ringKey = useBellRing(unreadCount, notificationsReady);
  const [updateAvailability, { isLoading }] = useUpdateAvailabilityMutation();
  const online = profile?.availability === "online";

  const handleAvailability = async (checked) => {
    try {
      await updateAvailability(checked ? "online" : "offline").unwrap();
      notifications.show({ title: "Availability updated", message: checked ? "You are now online" : "You are now offline", color: "green" });
    } catch (error) {
      notifications.show({ title: "Error", message: error?.data?.message || "Unable to update availability", color: "red" });
    }
  };

  return (
    <Group gap={10} className="admin-top-actions" wrap="nowrap">
      <Switch
        checked={online}
        onChange={(event) => handleAvailability(event.currentTarget.checked)}
        disabled={isLoading}
        color="green"
        size="sm"
        label={<Badge variant="light" color={online ? "green" : "gray"} size="sm">{online ? "Online" : "Offline"}</Badge>}
        aria-label="Toggle availability"
      />
      <ActionIcon variant="default" aria-label={`Switch to ${colorScheme === "dark" ? "light" : "dark"} theme`} onClick={toggleColorScheme}>
        {colorScheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      </ActionIcon>
      <Indicator key={`badge-${ringKey}`} classNames={{ indicator: ringKey ? "badge-blink-dot" : undefined }} label={unreadCount > 9 ? "9+" : unreadCount} size={16} color="violet" disabled={!unreadCount} offset={4}>
        <ActionIcon variant="default" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} onClick={onOpenNotifications}><span key={`bell-${ringKey}`} className={ringKey ? "bell-ring" : undefined}><Bell size={17} /></span></ActionIcon>
      </Indicator>
      <Group gap={8} wrap="nowrap">
        <Avatar radius="xl" size={32} color="violet" variant="light">{profile?.fullName?.charAt(0) || "R"}</Avatar>
        <Text size="sm" fw={500} visibleFrom="sm" truncate maw={140}>{profile?.fullName || "Rider"}</Text>
      </Group>
    </Group>
  );
};

export default DeliveryBoyHeader;
