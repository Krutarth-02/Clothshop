import { Badge } from "@mantine/core";

const statusColors = {
  assigned: "yellow",
  accepted: "blue",
  picked_up: "cyan",
  out_for_delivery: "indigo",
  delivered: "green",
  cancelled: "red",
  failed: "red",
};

const DeliveryStatusBadge = ({ status }) => {
  const label = status?.replaceAll("_", " ") || "Unknown";

  return (
    <Badge
      color={statusColors[status] || "gray"}
      variant="light"
      tt="capitalize"
    >
      {label}
    </Badge>
  );
};

export default DeliveryStatusBadge;
