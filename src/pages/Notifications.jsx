import { Bell, CheckCheck, Clock, Package } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import DashboardPageHeader from "../components/DashboardPageHeader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";
import { formatDateTime } from "../utils/format.js";

function Notifications() {
  const { user, notify } = useApp();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setNotifications(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId)
        .eq("user_id", user.id);

      if (error) throw error;

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, is_read: true } : item,
        ),
      );
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const markAllAsRead = async () => {
    if (!unreadCount || saving) return;

    setSaving(true);

    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (error) throw error;

      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true })),
      );
window.dispatchEvent(new Event('notifications-updated'))
      notify("All notifications marked as read.");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Notifications"
        description="Stay updated on your food rescue activities."
      />

      {/* Notifications toolbar */}
      <div className="notifications-toolbar">
        <div className="notifications-unread">
          <Bell size={18} />
          <span>
            <strong>{unreadCount}</strong> unread notification
            {unreadCount !== 1 ? "s" : ""}
          </span>
        </div>

        <button
          className="notifications-mark-all"
          type="button"
          onClick={markAllAsRead}
          disabled={!unreadCount || saving}
        >
          <CheckCheck size={17} />
          {saving ? "Saving..." : "Mark all as read"}
        </button>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="py-10 text-center text-slate-500">
          Loading notifications...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={fetchNotifications}
            className="ml-2 font-semibold underline"
            type="button"
          >
            Try again
          </button>
        </div>
      ) : notifications.length ? (
        /* Notifications list */
        <div className="notifications-list">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`notification-card ${
                !notification.is_read ? "unread" : ""
              }`}
            >
              <span className="notification-card-icon">
                {notification.type === "donation_request" ? (
                  <Package size={21} />
                ) : (
                  <Bell size={21} />
                )}
              </span>

              <div className="notification-card-content">
                <div className="notification-card-heading">
                  <h2>{notification.title}</h2>

                  {!notification.is_read && (
                    <span className="notification-new">NEW</span>
                  )}
                </div>

                <p className="notification-message">{notification.message}</p>

                <div className="notification-card-footer">
                  <span className="notification-date">
                    <Clock size={14} />
                    {formatDateTime(notification.created_at)}
                  </span>

                  {!notification.is_read && (
                    <button
                      type="button"
                      className="notification-read-button"
                      onClick={() => markAsRead(notification.id)}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="You're all caught up!"
          description="You don't have any notifications yet. New updates will appear here."
        />
      )}
    </div>
  );
}

export default Notifications;
