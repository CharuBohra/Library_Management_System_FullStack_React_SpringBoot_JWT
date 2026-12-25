export const RESERVATION_STATUS_CONFIG = {
  PENDING: { label: "Waiting", color: "bg-amber-50 text-amber-700" },
  AVAILABLE: { label: "Ready for pickup", color: "bg-green-50 text-green-700" },
  FULFILLED: { label: "Collected", color: "bg-blue-50 text-blue-700" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-50 text-gray-700" },
  EXPIRED: { label: "Hold expired", color: "bg-red-50 text-red-700" },
};

export const SHOW_OPTIONS = [
  { value: "ACTIVE", label: "Active (waiting or ready)" }, // the default
  { value: "", label: "All reservations" },
  // one option per status, reusing the labels above
  ...Object.entries(RESERVATION_STATUS_CONFIG).map(([code, info]) => ({
    value: code,
    label: info.label,
  })),
];

// The codes the row sends up to the page (the page imports these too)
export const RESERVATION_ACTIONS = {
  FULFIL: "fulfil",
  CANCEL: "cancel",
};
