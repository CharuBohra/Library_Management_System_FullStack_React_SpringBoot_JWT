// Payment status: code → what the admin sees + chip colour
export const PAYMENT_STATUS_CONFIG = {
  SUCCESS: { label: "Paid", color: "bg-green-50 text-green-700" },
  PENDING: { label: "Pending", color: "bg-amber-50 text-amber-700" },
  PROCESSING: { label: "Processing", color: "bg-blue-50 text-blue-700" },
  FAILURE: { label: "Failed", color: "bg-red-50 text-red-700" },
};

// Payment type: code → what the admin sees + chip colour
export const PAYMENT_TYPE_CONFIG = {
  MEMBERSHIP: { label: "Membership", color: "bg-indigo-50 text-indigo-700" },
  FINE: { label: "Fine", color: "bg-amber-50 text-amber-700" },
  LOST_BOOK_PENALTY: { label: "Lost book", color: "bg-gray-100 text-gray-700" },
  DAMAGED_BOOK_PENALTY: {
    label: "Damaged book",
    color: "bg-pink-50 text-pink-700",
  },
};
