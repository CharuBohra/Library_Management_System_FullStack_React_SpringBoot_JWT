import { Box, Toolbar } from "@mui/material";
import UserSidebar from "./UserSidebar";
import { Outlet } from "react-router";
import Navbar from "./Navbar";
import { DRAWER_WIDTH } from "../../constants/layout";
import { useState } from "react";
import { navigationItems, secondaryItems } from "./NavigationItems";
import { useAuth } from "../../hooks/useAuth";
import { AdminPanelSettings } from "@mui/icons-material";

const UserLayout = ({
  navItems = navigationItems,
  secondaryNavItems = secondaryItems,
  showAdminLink = false,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => setMobileOpen((prev) => !prev);
  const handleDrawerClose = () => setMobileOpen(false);

  const secondaryWithAdmin =
    isAdmin && showAdminLink
      ? [
          ...secondaryNavItems,
          {
            title: "Admin panel",
            path: "/admin",
            icon: <AdminPanelSettings />,
          },
        ]
      : secondaryNavItems;
  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "white" }}>
      {/* App bar */}
      <Navbar
        handleDrawerToggle={handleDrawerToggle}
        navItems={navItems}
        secondaryNavItems={secondaryWithAdmin}
      />

      {/* Profile Menu  */}

      {/* User sidebar */}
      <UserSidebar
        mobileOpen={mobileOpen}
        onClose={handleDrawerClose}
        navItems={navItems}
        secondaryNavItems={secondaryWithAdmin}
      />

      {/* Main content */}
      <Box
        component={"main"}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minHeight: "100vh",
        }}
      >
        <Toolbar />
        <Box>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default UserLayout;
