import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  BookOpen,
  LogOut,
  User,
  Settings,
  ChevronDown,
  Bell,
} from "lucide-react";
import "./Navbar.css";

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

const Navbar = ({ user: propUser, onLogout }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(propUser);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const notificationsRef = useRef(null);

  useEffect(() => {
    const syncUserFromLocalStorage = () => {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      if (storedUser) {
        console.log("Syncing user from localStorage:", storedUser);
        setUser(storedUser);
      }
    };

    syncUserFromLocalStorage();

    window.addEventListener("storage", syncUserFromLocalStorage);

    return () => {
      window.removeEventListener("storage", syncUserFromLocalStorage);
    };
  }, []);

  useEffect(() => {
    if (propUser) {
      setUser(propUser);
    }
  }, [propUser]);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      setNotificationsLoading(true);
      const { data } = await API.get("/notifications?page=1&limit=10");
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setNotificationsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchNotifications();

      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (onLogout) {
      onLogout();
    }
    navigate("/");
  };

  const handleViewProfile = () => {
    setDropdownOpen(false);
    navigate("/profile");
  };

  const handleMyBlogs = () => {
    setDropdownOpen(false);
    navigate("/my-blogs");
  };

  const handleDashboard = () => {
    setDropdownOpen(false);
    if (user?.role === "admin") {
      navigate("/admin/dashboard");
    } else {
      navigate("/blogs");
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      await API.patch(`/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((notif) =>
          notif._id === notificationId || notif.id === notificationId
            ? { ...notif, read: true }
            : notif,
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
      console.error("Failed to mark all notifications as read:", error);
    }
  };

  const getProfileImageUrl = (profilePicture) => {
    if (!profilePicture) return null;

    if (profilePicture.startsWith("http")) {
      return profilePicture;
    }

    return `http://localhost:5000${profilePicture}`;
  };

  const profileImageUrl = getProfileImageUrl(user?.profilePicture);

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
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400)
      return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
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

  return (
    <header className="blog-navbar">
      <div className="navbar-container">
        <div
          className="navbar-left"
          onClick={handleDashboard}
          style={{ cursor: "pointer" }}
        >
          <BookOpen size={32} className="navbar-logo-icon" />
          <h1 className="navbar-title">BlogHub</h1>
        </div>

        <div className="navbar-right">
          <div className="notifications-dropdown" ref={notificationsRef}>
            <button
              className={`notification-trigger ${unreadCount > 0 ? "unread" : ""}`}
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              disabled={notificationsLoading}
            >
              <Bell size={24} />
              {unreadCount > 0 && (
                <span className="notification-badge">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="notifications-menu">
                <div className="notifications-header">
                  <h3>Notifications</h3>
                  {unreadCount > 0 && (
                    <button
                      className="mark-all-read"
                      onClick={markAllAsRead}
                      disabled={notificationsLoading}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="notifications-list">
                  {notificationsLoading ? (
                    <div className="notification-item loading">
                      <span>Loading notifications...</span>
                    </div>
                  ) : notifications.length > 0 ? (
                    notifications.map((notification) => (
                      <div
                        key={notification._id || notification.id}
                        className={`notification-item ${
                          !notification.read ? "unread" : ""
                        }`}
                        onClick={() =>
                          markNotificationAsRead(
                            notification._id || notification.id,
                          )
                        }
                      >
                        <div className="notification-icon-container">
                          <span className="notification-emoji">
                            {getNotificationIcon(notification.type)}
                          </span>
                        </div>
                        <div className="notification-content">
                          <p className="notification-message">
                            {getNotificationMessage(notification)}
                          </p>
                          <span className="notification-time">
                            {formatTimeAgo(
                              notification.createdAt || notification.time,
                            )}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="notification-item empty">
                      <p>No notifications yet</p>
                      <small>Interact with blogs to get notifications!</small>
                    </div>
                  )}
                </div>

                <div className="notifications-footer">
                  <button
                    className="view-all-notifications"
                    onClick={() => {
                      setNotificationsOpen(false);
                      navigate("/notifications");
                    }}
                  >
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="profile-dropdown" ref={dropdownRef}>
            <button
              className="profile-trigger"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <div className="navbar-user-avatar">
                {profileImageUrl ? (
                  <img
                    src={profileImageUrl}
                    alt={user?.name}
                    onError={(e) => {
                      console.error(
                        "Navbar avatar image failed to load:",
                        e.target.src,
                      );
                      e.target.style.display = "none";
                      e.target.parentElement.innerHTML =
                        user?.name?.charAt(0).toUpperCase() || "U";
                    }}
                  />
                ) : (
                  <span>{user?.name?.charAt(0).toUpperCase() || "U"}</span>
                )}
              </div>
              <div className="navbar-user-details">
                <span className="navbar-user-name">{user?.name}</span>
                <span className="navbar-user-role">
                  {user?.role === "admin" ? "Administrator" : "Member"}
                </span>
              </div>
              <ChevronDown
                size={20}
                className={`dropdown-icon ${dropdownOpen ? "open" : ""}`}
              />
            </button>

            {dropdownOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <div className="dropdown-avatar">
                    {profileImageUrl ? (
                      <img
                        src={profileImageUrl}
                        alt={user?.name}
                        onError={(e) => {
                          console.error(
                            "Dropdown avatar image failed to load:",
                            e.target.src,
                          );
                          e.target.style.display = "none";
                          e.target.parentElement.innerHTML =
                            user?.name?.charAt(0).toUpperCase() || "U";
                        }}
                      />
                    ) : (
                      <span>{user?.name?.charAt(0).toUpperCase() || "U"}</span>
                    )}
                  </div>
                  <div className="dropdown-user-info">
                    <p className="dropdown-name">{user?.name}</p>
                    <p className="dropdown-email">{user?.email}</p>
                  </div>
                </div>

                <div className="dropdown-divider"></div>

                <div className="dropdown-items">
                  <button className="dropdown-item" onClick={handleViewProfile}>
                    <User size={18} />
                    <span>View Profile</span>
                  </button>

                  {user?.role === "user" && (
                    <button className="dropdown-item" onClick={handleMyBlogs}>
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                      </svg>
                      <span>My Blogs</span>
                    </button>
                  )}

                  {user?.role === "admin" && (
                    <button
                      className="dropdown-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate("/admin/dashboard");
                      }}
                    >
                      <Settings size={18} />
                      <span>Admin Dashboard</span>
                    </button>
                  )}
                </div>

                <div className="dropdown-divider"></div>

                <button className="dropdown-item logout" onClick={handleLogout}>
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
