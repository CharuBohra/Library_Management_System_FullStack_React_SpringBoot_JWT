export const SUBSCRIPTION_STATUS_CONFIG = {
  ACTIVE: { label: "Active", color: "bg-green-50 text-green-700" },
  ENDED: { label: "Ended", color: "bg-amber-50 text-amber-700" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-50 text-gray-700" },
};

export const SHOW_SUBSCRIPTION_OPTIONS = [
  { value: "ACTIVE", label: "Active subscriptions" }, // the default
  { value: "", label: "All subscriptions" },
];
