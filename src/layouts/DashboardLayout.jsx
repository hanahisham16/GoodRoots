import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  HandHeart,
  LayoutDashboard,
  LogOut,
  Menu,
  Map,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";
import { formatRole } from "../utils/format.js";

const navigation = {
  donor: [
    {
      label: "Overview",
      path: "/dashboard/donor",
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: "My donations",
      path: "/dashboard/donor/donations",
      icon: Package,
    },
    {
      label: "Donation requests",
      path: "/dashboard/donor/requests",
      icon: HandHeart,
    },
    {
      label: "Notifications",
      path: "/dashboard/donor/notifications",
      icon: Bell,
      notification: true,
    },
  ],
  charity: [
    {
      label: "Overview",
      path: "/dashboard/charity",
      icon: LayoutDashboard,
      end: true,
    },
    { label: "Find food", path: "/dashboard/charity/browse", icon: Search },
    {
      label: "My requests",
      path: "/dashboard/charity/requests",
      icon: ClipboardList,
    },
    {
      label: "Organization profile",
      path: "/dashboard/charity/profile",
      icon: Building2,
    },
    {
      label: "Notifications",
      path: "/dashboard/charity/notifications",
      icon: Bell,
      notification: true,
    },
  ],
  volunteer: [
    {
      label: "Overview",
      path: "/dashboard/volunteer",
      icon: LayoutDashboard,
      end: true,
    },
    { label: "Available tasks", path: "/dashboard/volunteer/tasks", icon: Map },
    {
      label: "My deliveries",
      path: "/dashboard/volunteer/deliveries",
      icon: Truck,
    },
    {
      label: "Notifications",
      path: "/dashboard/volunteer/notifications",
      icon: Bell,
      notification: true,
    },
  ],
  admin: [
    {
      label: "Overview",
      path: "/dashboard/admin",
      icon: LayoutDashboard,
      end: true,
    },
    { label: "Manage users", path: "/dashboard/admin/users", icon: Users },
    {
      label: "Manage donations",
      path: "/dashboard/admin/donations",
      icon: Package,
    },
    {
      label: "Requests & activity",
      path: "/dashboard/admin/activity",
      icon: ClipboardList,
    },
    { label: "Reports", path: "/dashboard/admin/reports", icon: BarChart3 },
    {
      label: "Notifications",
      path: "/dashboard/admin/notifications",
      icon: Bell,
      notification: true,
    },
  ],
};

function getSectionTitle(pathname, items) {
  return (
    items.find((item) => item.path === pathname)?.label ||
    items.find(
      (item) => item.path !== pathname && pathname.startsWith(`${item.path}/`),
    )?.label ||
    "Workspace"
  );
}

function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { user, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const links = navigation[user.role] || navigation.donor;

  const fetchUnreadCount = useCallback(async () => {
    if (!user?.id) return;

    const { count, error } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (!error) {
      setUnreadCount(count || 0);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount, location.pathname]);
  useEffect(() => {
    const handleNotificationsUpdate = () => {
      fetchUnreadCount();
    };

    window.addEventListener("notifications-updated", handleNotificationsUpdate);

    return () => {
      window.removeEventListener(
        "notifications-updated",
        handleNotificationsUpdate,
      );
    };
  }, [fetchUnreadCount]);
  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="dashboard-shell">
      <button
        className="mobile-menu-button"
        type="button"
        aria-label={menuOpen ? "Close dashboard menu" : "Open dashboard menu"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={21} /> : <Menu size={21} />}
      </button>

      {menuOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar${menuOpen ? " sidebar-open" : ""}`}>
        <Brand />

        <div className="workspace-label">YOUR WORKSPACE</div>

        <nav
          className="role-nav"
          aria-label={`${formatRole(user.role)} navigation`}
        >
          {links.map(({ label, path, icon: Icon, end, notification }) => (
            <NavLink
              end={end}
              key={path}
              to={path}
              className={({ isActive }) =>
                `sidebar-link${isActive ? " active" : ""}`
              }
              onClick={() => setMenuOpen(false)}
            >
              <span className="sidebar-link-icon">
                <Icon size={19} />

                {notification && unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </span>

              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-profile">
            <span className="profile-avatar">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <span className="profile-details">
              <strong>{user.name}</strong>
              <small>{user.organization || formatRole(user.role)}</small>
            </span>
          </div>

          <button
            className="sidebar-link logout-link"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={18} /> Log out
          </button>

          {user.role === "charity" && (
            <NavLink
              className="sidebar-link sidebar-settings"
              to="/dashboard/charity/profile"
              onClick={() => setMenuOpen(false)}
            >
              <Settings size={18} /> Organization settings
            </NavLink>
          )}

          {user.role === "admin" && (
            <span className="admin-indicator">
              <ShieldCheck size={15} /> Demo administrator
            </span>
          )}
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-title">
            <span className="topbar-eyebrow">GOODROOTS WORKSPACE</span>
            <span className="topbar-section">
              {getSectionTitle(location.pathname, links)}
            </span>
          </div>

          <div className="topbar-user">
            <span className="topbar-avatar">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <span>
              <strong>{user.name}</strong>
              <small>{formatRole(user.role)}</small>
            </span>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>

        <div className="dashboard-note">A little good goes a long way.</div>
      </div>
    </div>
  );
}

export default DashboardLayout;
