export const statusColor = (status) => ({
  delivered: "green", failed: "red", cancelled: "gray", returned: "gray", pending: "yellow", searching: "yellow",
  assigned: "blue", accepted: "blue", booked: "blue", pickup_started: "indigo", picked_up: "indigo", in_transit: "violet", out_for_delivery: "violet",
}[status] || "gray");
export const availabilityColor = (value) => ({ online: "green", busy: "yellow", offline: "gray" }[value] || "gray");
export const label = (value) => String(value || "—").replaceAll("_", " ");
export const deliveryTotal = (delivery) => Number(delivery?.charges?.total ?? delivery?.charges?.deliveryFee) || 0;
export const unassignedStatuses = ["pending", "searching"];
