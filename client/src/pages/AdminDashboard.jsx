import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Users,
  BookOpen,
  TrendingUp,
  UserCheck,
  Shield,
  LogOut,
  Menu,
  X,
  Search,
  Trash2,
  Ban,
  CheckCircle,
  Eye,
  Edit,
  Calendar,
  Hash,
  Filter,
} from "lucide-react";
import "./AdminDashboard.css";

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

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [dashboardData, setDashboardData] = useState(null);
  const [users, setUsers] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [blogSearchTerm, setBlogSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [blogCurrentPage, setBlogCurrentPage] = useState(1);
  const [blogTotalPages, setBlogTotalPages] = useState(1);
  const [admin, setAdmin] = useState(null);
  const [blogFilter, setBlogFilter] = useState("all");

  // ✅ FIXED: Profile picture helper function
  const getAvatarUrl = useCallback((profilePicture) => {
    if (!profilePicture) return null;

    // Handle different URL formats
    if (profilePicture.startsWith("http")) {
      return profilePicture;
    }

    // Handle relative paths from your backend
    if (profilePicture.startsWith("/uploads/")) {
      return `http://localhost:5000${profilePicture}`;
    }

    // Handle Cloudinary/other CDN URLs
    return profilePicture;
  }, []);

  // ✅ FIXED: Avatar fallback component
  const Avatar = ({ profilePicture, name, size = 40, className = "" }) => {
    const avatarUrl = getAvatarUrl(profilePicture);
    const initials = name ? name.charAt(0).toUpperCase() : "?";

    return (
      <div
        className={`avatar ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: size / 3,
          lineHeight: `${size}px`,
        }}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={`${name || "User"} avatar`}
            onError={(e) => {
              // ✅ On error, show initials instead
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "block";
            }}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              borderRadius: "50%",
            }}
          />
        ) : null}
        <span className="avatar-initials">{initials}</span>
      </div>
    );
  };

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!token || !userStr) {
      navigate("/", { replace: true });
      return;
    }

    try {
      const user = JSON.parse(userStr);
      if (!user || user.role !== "admin") {
        navigate("/", { replace: true });
        return;
      }
      setAdmin(user);
    } catch (error) {
      console.error("Error parsing user data:", error);
      navigate("/", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (admin) {
      fetchDashboardData();
    }
  }, [admin]);

  useEffect(() => {
    if (activeTab === "users" && admin) {
      fetchUsers(currentPage);
    }
  }, [activeTab, currentPage, admin]);

  useEffect(() => {
    if (activeTab === "blogs" && admin) {
      fetchBlogs(blogCurrentPage, blogFilter);
    }
  }, [activeTab, blogCurrentPage, blogFilter, admin]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/dashboard/admin");
      setDashboardData(data);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (page = 1) => {
    try {
      setLoading(true);
      const { data } = await API.get(
        `/dashboard/admin/users?page=${page}&limit=10`,
      );
      setUsers(data.users);
      setCurrentPage(data.currentPage);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Error fetching users:", error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchBlogs = async (page = 1, filter = "all") => {
    try {
      setLoading(true);
      const params = {
        page: page,
        limit: 10,
      };

      if (filter !== "all") {
        params.status = filter;
      }

      const { data } = await API.get("/dashboard/admin/blogs", { params });
      console.log("Fetched blogs:", data);
      setBlogs(data.blogs || []);
      setBlogCurrentPage(data.currentPage || 1);
      setBlogTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching blogs:", error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        handleLogout();
      } else {
        setBlogs([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    if (
      !window.confirm(
        `Are you sure you want to ${currentStatus ? "deactivate" : "activate"} this user?`,
      )
    ) {
      return;
    }

    try {
      await API.patch(`/dashboard/admin/users/${userId}/toggle-status`);
      fetchUsers(currentPage);
      fetchDashboardData();
    } catch (error) {
      console.error("Error toggling user status:", error);
      alert("Failed to update user status");
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete ${userName}? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      await API.delete(`/dashboard/admin/users/${userId}`);
      fetchUsers(currentPage);
      fetchDashboardData();
      alert("User deleted successfully");
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Failed to delete user");
    }
  };

  const handleDeleteBlog = async (blogId, blogTitle) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${blogTitle}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      await API.delete(`/dashboard/admin/blogs/${blogId}`);
      fetchBlogs(blogCurrentPage, blogFilter);
      fetchDashboardData();
      alert("Blog deleted successfully");
    } catch (error) {
      console.error("Error deleting blog:", error);
      alert("Failed to delete blog");
    }
  };

  const handleToggleBlogStatus = async (blogId, currentIsPublished) => {
    const newStatus = !currentIsPublished;
    const statusText = newStatus ? "publish" : "unpublish";

    if (!window.confirm(`Are you sure you want to ${statusText} this blog?`)) {
      return;
    }

    try {
      await API.patch(`/dashboard/admin/blogs/${blogId}/toggle-publish`);
      fetchBlogs(blogCurrentPage, blogFilter);
      fetchDashboardData();
      alert(`Blog ${statusText}ed successfully!`);
    } catch (error) {
      console.error("Error toggling blog status:", error);
      alert(`Failed to ${statusText} blog`);
    }
  };

  const handleViewBlog = (blogId) => {
    navigate(`/blogs/${blogId}`);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/", { replace: true });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid Date";
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const filteredBlogs = blogs.filter(
    (blog) =>
      blog.title?.toLowerCase().includes(blogSearchTerm.toLowerCase()) ||
      blog.authorName?.toLowerCase().includes(blogSearchTerm.toLowerCase()),
  );

  if (loading && !dashboardData) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>Verifying access...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-header">
          <div className="logo">
            <Shield size={32} />
            <span>Admin Panel</span>
          </div>
          <button
            className="toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <TrendingUp size={20} />
            <span>Overview</span>
          </button>
          <button
            className={`nav-item ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <Users size={20} />
            <span>Manage Users</span>
          </button>
          <button
            className={`nav-item ${activeTab === "blogs" ? "active" : ""}`}
            onClick={() => setActiveTab("blogs")}
          >
            <BookOpen size={20} />
            <span>Blogs</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="admin-info">
            {/* ✅ FIXED: Admin profile picture */}
            <Avatar
              profilePicture={admin.profilePicture}
              name={admin.name}
              size={40}
              className="admin-sidebar-avatar"
            />
            <div className="admin-details">
              <p className="admin-name">{admin?.name}</p>
              <p className="admin-role">Administrator</p>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="dashboard-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage your blog platform</p>
          </div>
          <button
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu size={24} />
          </button>
        </header>

        <div className="content-area">
          {activeTab === "overview" && dashboardData && (
            <div className="overview-section">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon users">
                    <Users size={28} />
                  </div>
                  <div className="stat-info">
                    <p className="stat-label">Total Users</p>
                    <h3 className="stat-value">
                      {dashboardData.stats?.totalUsers || 0}
                    </h3>
                    <p className="stat-change positive">
                      +{dashboardData.stats?.newUsersThisMonth || 0} this month
                    </p>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon active">
                    <UserCheck size={28} />
                  </div>
                  <div className="stat-info">
                    <p className="stat-label">Active Users</p>
                    <h3 className="stat-value">
                      {dashboardData.stats?.activeUsers || 0}
                    </h3>
                    <p className="stat-change">
                      {dashboardData.stats?.totalUsers
                        ? Math.round(
                            (dashboardData.stats.activeUsers /
                              dashboardData.stats.totalUsers) *
                              100,
                          )
                        : 0}
                      % of total
                    </p>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blogs">
                    <BookOpen size={28} />
                  </div>
                  <div className="stat-info">
                    <p className="stat-label">Total Blogs</p>
                    <h3 className="stat-value">
                      {dashboardData.stats?.totalBlogs || 0}
                    </h3>
                    <p className="stat-change">Published</p>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon admins">
                    <Shield size={28} />
                  </div>
                  <div className="stat-info">
                    <p className="stat-label">Admins</p>
                    <h3 className="stat-value">
                      {dashboardData.stats?.totalAdmins || 0}
                    </h3>
                    <p className="stat-change">Active</p>
                  </div>
                </div>
              </div>

              <div className="recent-section">
                <div className="section-header">
                  <h2>Recent Users</h2>
                  <button
                    className="view-all-btn"
                    onClick={() => setActiveTab("users")}
                  >
                    View All
                  </button>
                </div>
                <div className="users-table-container">
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Joined</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboardData.recentUsers?.map((user) => (
                        <tr key={user._id}>
                          <td>
                            <div className="user-cell">
                              {/* ✅ FIXED: Recent users profile pictures */}
                              <Avatar
                                profilePicture={user.profilePicture}
                                name={user.name}
                                size={32}
                              />
                              <span>{user.name}</span>
                            </div>
                          </td>
                          <td>{user.email}</td>
                          <td>{formatDate(user.createdAt)}</td>
                          <td>
                            <span
                              className={`status-badge ${
                                user.isActive ? "active" : "inactive"
                              }`}
                            >
                              {user.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "users" && (
            <div className="users-section">
              <div className="section-header">
                <h2>User Management</h2>
                <div className="search-box">
                  <Search size={20} />
                  <input
                    type="text"
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="users-table-container">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th>Last Login</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user._id}>
                        <td>
                          <div className="user-cell">
                            {/* ✅ FIXED: Users table profile pictures */}
                            <Avatar
                              profilePicture={user.profilePicture}
                              name={user.name}
                              size={40}
                            />
                            <div>
                              <p className="user-name">{user.name}</p>
                              {user.emailVerified && (
                                <span className="verified-badge">
                                  ✓ Verified
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>{user.email}</td>
                        <td>{formatDate(user.createdAt)}</td>
                        <td>
                          {user.lastLogin
                            ? formatDate(user.lastLogin)
                            : "Never"}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${
                              user.isActive ? "active" : "inactive"
                            }`}
                          >
                            {user.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className={`action-btn ${
                                user.isActive ? "deactivate" : "activate"
                              }`}
                              onClick={() =>
                                handleToggleUserStatus(user._id, user.isActive)
                              }
                              title={
                                user.isActive
                                  ? "Deactivate User"
                                  : "Activate User"
                              }
                            >
                              {user.isActive ? (
                                <Ban size={18} />
                              ) : (
                                <CheckCircle size={18} />
                              )}
                            </button>
                            <button
                              className="action-btn delete"
                              onClick={() =>
                                handleDeleteUser(user._id, user.name)
                              }
                              title="Delete User"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="page-btn"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <span className="page-info">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="page-btn"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "blogs" && (
            <div className="blogs-section">
              <div className="section-header">
                <h2>Blog Management</h2>
                <div className="header-controls">
                  <div className="search-box">
                    <Search size={20} />
                    <input
                      type="text"
                      placeholder="Search blogs..."
                      value={blogSearchTerm}
                      onChange={(e) => setBlogSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="filter-group">
                    <Filter size={18} />
                    <select
                      value={blogFilter}
                      onChange={(e) => {
                        setBlogFilter(e.target.value);
                        setBlogCurrentPage(1);
                      }}
                      className="filter-select"
                    >
                      <option value="all">All Blogs</option>
                      <option value="published">Published</option>
                      <option value="draft">Drafts</option>
                    </select>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="loading-state">
                  <div className="loader"></div>
                  <p>Loading blogs...</p>
                </div>
              ) : filteredBlogs.length === 0 ? (
                <div className="empty-state">
                  <BookOpen size={64} />
                  <h3>No Blogs Found</h3>
                  <p>
                    {blogSearchTerm
                      ? "No blogs match your search criteria"
                      : "No blogs available yet"}
                  </p>
                </div>
              ) : (
                <>
                  <div className="blogs-table-container">
                    <table className="blogs-table">
                      <thead>
                        <tr>
                          <th>Blog Title</th>
                          <th>Author</th>
                          <th>Category</th>
                          <th>Created</th>
                          <th>Views</th>
                          <th>Likes</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBlogs.map((blog) => (
                          <tr key={blog.id}>
                            <td>
                              <div className="blog-title-cell">
                                <p className="blog-title-text">
                                  {blog.title || "Untitled"}
                                </p>
                                <p className="blog-excerpt">
                                  {blog.excerpt?.substring(0, 60)}...
                                </p>
                              </div>
                            </td>
                            <td>
                              <div className="author-cell">
                                <span>{blog.authorName || "Unknown"}</span>
                                <small>{blog.authorEmail}</small>
                              </div>
                            </td>
                            <td>
                              <span className="category-badge">
                                {blog.category}
                              </span>
                            </td>
                            <td>
                              <div className="date-cell">
                                <Calendar size={14} />
                                <span>{formatDate(blog.date)}</span>
                              </div>
                            </td>
                            <td>
                              <div className="stat-cell">
                                <Eye size={14} />
                                <span>{blog.views || 0}</span>
                              </div>
                            </td>
                            <td>
                              <div className="stat-cell">
                                <CheckCircle size={14} />
                                <span>{blog.likes || 0}</span>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`status-badge ${
                                  blog.isPublished ? "published" : "draft"
                                }`}
                              >
                                {blog.isPublished ? "Published" : "Draft"}
                              </span>
                            </td>
                            <td>
                              <div className="action-buttons">
                                <button
                                  className="action-btn view"
                                  onClick={() => handleViewBlog(blog.id)}
                                  title="View Blog"
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  className={`action-btn ${
                                    blog.isPublished ? "unpublish" : "publish"
                                  }`}
                                  onClick={() =>
                                    handleToggleBlogStatus(
                                      blog.id,
                                      blog.isPublished,
                                    )
                                  }
                                  title={
                                    blog.isPublished
                                      ? "Unpublish Blog"
                                      : "Publish Blog"
                                  }
                                >
                                  {blog.isPublished ? (
                                    <Ban size={16} />
                                  ) : (
                                    <CheckCircle size={16} />
                                  )}
                                </button>
                                <button
                                  className="action-btn delete"
                                  onClick={() =>
                                    handleDeleteBlog(blog.id, blog.title)
                                  }
                                  title="Delete Blog"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {blogTotalPages > 1 && (
                    <div className="pagination">
                      <button
                        className="page-btn"
                        onClick={() => setBlogCurrentPage(blogCurrentPage - 1)}
                        disabled={blogCurrentPage === 1}
                      >
                        Previous
                      </button>
                      <span className="page-info">
                        Page {blogCurrentPage} of {blogTotalPages}
                      </span>
                      <button
                        className="page-btn"
                        onClick={() => setBlogCurrentPage(blogCurrentPage + 1)}
                        disabled={blogCurrentPage === blogTotalPages}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
