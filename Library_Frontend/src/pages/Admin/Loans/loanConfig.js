export const LOAN_STATUS_CONFIG = {
  CHECKED_OUT: { label: "Checked out", color: "bg-blue-50 text-blue-700" },
  OVERDUE: { label: "Overdue", color: "bg-red-50 text-red-700" },
  RETURNED: { label: "Returned", color: "bg-green-50 text-green-700" },
  LOST: { label: "Lost", color: "bg-gray-50 text-gray-700" },
  DAMAGED: { label: "Damaged", color: "bg-amber-50 text-amber-700" },
};

export const BOOK_LOAN_CONDITION = {
  GOOD: {
    label: "Good",
    help: "Back on the shelf. The next reservation will be served.",
  },
  DAMAGED: {
    label: "Damaged",
    help: "Kept aside for repair. A damage fine will be added.",
  },
  LOST: {
    label: "Lost",
    help: "Removed from stock permanently. A lost-book fine will be added.",
  },
};

export const LOAN_LENGTHS = [
  { label: "Plan default", value: "" },
  { label: "7 days", value: 7 },
  { label: "14 days", value: 14 },
  { label: "21 days", value: 21 },
  { label: "30 days", value: 30 },
];
