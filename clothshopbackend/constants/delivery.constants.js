const DELIVERY_MODES = {
  OWN: "own",
  THIRD_PARTY: "third_party",
};

const DELIVERY_STATUSES = [
  "pending",
  "searching",
  "assigned",
  "booked",
  "accepted",
  "pickup_started",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "failed",
  "cancelled",
  "return_requested",
  "return_in_transit",
  "returned",
];

const DELIVERY_BOY_STATUSES = ["active", "inactive", "suspended"];

const DELIVERY_AVAILABILITY = ["online", "offline", "busy"];

const DELIVERY_PROVIDERS = [
  "shadowfax",
  "shiprocket",
  "porter",
  "delhivery",
];

const PROVIDER_ACCOUNT_TYPES = ["platform", "workspace"];

const PROVIDER_STATUSES = ["active", "inactive", "testing"];

const VEHICLE_TYPES = [
  "bike",
  "scooter",
  "bicycle",
  "three_wheeler",
  "four_wheeler",
  "other",
];

module.exports = {
  DELIVERY_MODES,
  DELIVERY_STATUSES,
  DELIVERY_BOY_STATUSES,
  DELIVERY_AVAILABILITY,
  DELIVERY_PROVIDERS,
  PROVIDER_ACCOUNT_TYPES,
  PROVIDER_STATUSES,
  VEHICLE_TYPES,
};
