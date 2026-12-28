import {
  BookmarkAdded,
  CardMembership,
  Dashboard,
  EventNote,
  MenuBook,
  Payments,
  People,
  Person,
  Receipt,
  Settings,
} from "@mui/icons-material";

export const adminSecondaryItems = [
  {
    title: "Profile",
    path: "/admin/profile",
    icon: <Person />,
  },
  {
    title: "Settings",
    path: "/admin/settings",
    icon: <Settings />,
  },
];

export const adminNavItems = [
  {
    title: "Dashboard",
    path: "/admin",
    exact: true,
    icon: <Dashboard />,
    description: "Overview & Stats",
  },
  {
    title: "Books",
    path: "/admin/books",
    icon: <MenuBook />,
    description: "All Books",
  },
  {
    title: "Loans",
    path: "/admin/loans",
    icon: <EventNote />,
    description: "All members loans",
  },
  {
    title: "Reservations",
    path: "/admin/reservations",
    icon: <BookmarkAdded />,
    description: "All members reservation",
  },
  {
    title: "Fines",
    path: "/admin/fines",
    icon: <Receipt />,
    description: "All fines",
  },
  {
    title: "Subscriptions",
    path: "/admin/subscriptions",
    icon: <CardMembership />,
    description: "Manage Subscriptions",
  },
  {
    title: "Users",
    path: "/admin/users",
    icon: <People />,
    description: "View all users",
  },
  {
    title: "Payments",
    path: "/admin/payments",
    icon: <Payments />,
    description: "View all payments",
  },
];
