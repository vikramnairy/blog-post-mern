import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Bell, Trash2, CheckCheck } from "lucide-react";
import Navbar from "../components/Navbar";
import "./Notifications.css";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const Notifications = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!userData || !token) {
      navigate("/");
      return;
    }

    setUser(userData);
    fetchNotifications();
  }, [navigate]);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/notifications?page=1&limit=50");
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const markAsRead = async (notificationId) => {
    try {
      await API.patch(`/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((notif) =>
          notif._id === notificationId ? { ...notif, read: true } : notif,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.patch("/notifications/read-all");
      setNotifications((prev) =>
        prev.map((notif) => ({ ...notif, read: true })),
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const getNotificationIcon = (type) => {
    const iconMap = {
      like: "❤️",
      comment: "💬",
      view: "👁️",
      follow: "👤",
      blog_featured: "⭐",
    };
    return iconMap[type] || "🔔";
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600)
      return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400)
      return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800)
      return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getNotificationMessage = (notification) => {
    if (notification.data?.senderName) {
      return notification.message;
    }

    if (notification.sender?.name) {
      const action =
        notification.type === "like"
          ? "liked"
          : notification.type === "comment"
            ? "commented on"
            : notification.type === "view"
              ? "viewed"
              : "interacted with";
      const blogTitle = notification.data?.blogTitle || "your blog";
      return `${notification.sender.name} ${action} "${blogTitle}"`;
    }

    return notification.message || "New notification";
  };

  const filteredNotifications = notifications.filter((notif) => {
    if (filter === "unread") return !notif.read;
    if (filter === "read") return notif.read;
    return true;
  });

  if (loading) {
    return (
      <>
        <Navbar user={user} />
        <div className="notifications-page-loading">
          <div className="loader"></div>
          <p>Loading notifications...</p>
        </div>
      </>
    );
  }

  return (
    <div className="notifications-page">
      <Navbar user={user} />

      <main className="notifications-main">
        <div className="notifications-container">
          <div className="notifications-page-header">
            <button className="back-button" onClick={() => navigate(-1)}>
              <ArrowLeft size={20} />
              Back
            </button>

            <div className="notifications-title-section">
              <h1>
                <Bell size={28} />
                Notifications
              </h1>
              {unreadCount > 0 && (
                <span className="unread-badge">{unreadCount} unread</span>
              )}
            </div>

            <div className="notifications-actions">
              <div className="filter-tabs">
                <button
                  className={`filter-tab ${filter === "all" ? "active" : ""}`}
                  onClick={() => setFilter("all")}
                >
                  All
                </button>
                <button
                  className={`filter-tab ${filter === "unread" ? "active" : ""}`}
                  onClick={() => setFilter("unread")}
                >
                  Unread
                </button>
                <button
                  className={`filter-tab ${filter === "read" ? "active" : ""}`}
                  onClick={() => setFilter("read")}
                >
                  Read
                </button>
              </div>

              {unreadCount > 0 && (
                <button className="mark-all-read-btn" onClick={markAllAsRead}>
                  <CheckCheck size={18} />
                  Mark all as read
                </button>
              )}
            </div>
          </div>

          <div className="notifications-list-page">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-card ${!notification.read ? "unread" : ""}`}
                  onClick={() =>
                    !notification.read && markAsRead(notification._id)
                  }
                >
                  <div className="notification-icon-box">
                    <span className="notification-type-icon">
                      {getNotificationIcon(notification.type)}
                    </span>
                  </div>

                  <div className="notification-details">
                    <p className="notification-text">
                      {getNotificationMessage(notification)}
                    </p>
                    <span className="notification-timestamp">
                      {formatTimeAgo(notification.createdAt)}
                    </span>
                  </div>

                  {!notification.read && (
                    <div className="unread-indicator" title="Unread"></div>
                  )}
                </div>
              ))
            ) : (
              <div className="no-notifications">
                <Bell size={64} />
                <h3>No {filter !== "all" ? filter : ""} notifications</h3>
                <p>
                  {filter === "unread"
                    ? "You're all caught up!"
                    : "Interact with blogs to get notifications"}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Notifications;
