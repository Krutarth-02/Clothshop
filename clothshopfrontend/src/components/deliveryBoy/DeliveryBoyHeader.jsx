import { ActionIcon, Badge, Button, Group, Indicator, Switch } from "@mantine/core";
import { Bell, ChevronDown, LogOut, Moon, Sun, UserRound } from "lucide-react";
import ActionMenu from "../common/ActionMenu";
import UserAvatar from "../common/UserAvatar";
import { notifications } from "@mantine/notifications";
import useBellRing from "../../hooks/useBellRing";
import { useUpdateAvailabilityMutation } from "../../features/deliveryBoy/deliveryBoyApi";

// Right-hand actions of the rider top bar (availability, theme, notifications, account).
const DeliveryBoyHeader = ({ profile, colorScheme, toggleColorScheme, unreadCount = 0, notificationsReady = false, onOpenNotifications, onSignOut, signingOut = false }) => {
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
        <ActionIcon variant="default" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} onClick={onOpenNotifications}><Bell size={17} /></ActionIcon>
      </Indicator>
      <ActionMenu label={profile?.fullName || "Rider account"} radius="md" disabled={signingOut} items={[
        { label: "My profile", icon: <UserRound size={16} />, to: "/delivery-boy/profile" },
        { label: signingOut ? "Signing out…" : "Sign out", icon: <LogOut size={16} />, action: onSignOut, danger: true },
      ]} target={<Button className="admin-account-trigger" variant="subtle" color="gray" aria-label="Open rider account menu" rightSection={<ChevronDown size={14} />}><UserAvatar user={{ fullName: profile?.fullName, image: profile?.profilePicture }} size={32} radius="xl" color="gray" variant="light" /><span className="admin-account-name">My account</span></Button>} />
    </Group>
  );
};

export default DeliveryBoyHeader;
