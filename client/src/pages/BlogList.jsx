import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  BookOpen,
  Plus,
  Search,
  Heart,
  MessageCircle,
  Eye,
  User,
  TrendingUp,
  Clock,
  X,
} from "lucide-react";
import Navbar from "../components/Navbar";
import CreateBlogModal from "../components/CreateBlogModal";
import "./BlogList.css";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Add token to all requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const BlogList = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [stats, setStats] = useState({
    totalBlogs: 0,
    totalViews: 0,
    totalLikes: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [category, setCategory] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const categories = [
    "All",
    "Technology",
    "Programming",
    "Web Development",
    "Backend",
    "Frontend",
    "Mobile",
    "DevOps",
    "Database",
    "AI/ML",
    "Other",
  ];

  // Fetch blogs with proper dependency handling
  const fetchBlogs = useCallback(
    async (page = currentPage, cat = category, search = searchTerm) => {
      try {
        setLoading(true);
        const params = {
          page,
          limit: 12,
        };

        if (search.trim()) {
          params.search = search.trim();
        }

        if (cat && cat !== "All") {
          params.category = cat;
        }

        const { data } = await API.get("/blogs", { params });
        setBlogs(data.blogs || []);
        setTotalPages(data.totalPages || 1);
        setCurrentPage(page);
      } catch (error) {
        console.error("Error fetching blogs:", error);
        if (error.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/");
        }
        setBlogs([]);
      } finally {
        setLoading(false);
      }
    },
    [navigate],
  );

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await API.get("/blogs/stats");
      setStats({
        totalBlogs: data.totalBlogs || 0,
        totalViews: data.totalViews || 0,
        totalLikes: data.totalLikes || 0,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      setStats({ totalBlogs: 0, totalViews: 0, totalLikes: 0 });
    }
  }, []);

  // Initial load and auth check
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!userData || !token || userData.role !== "user") {
      navigate("/");
      return;
    }

    setUser(userData);
    fetchStats();
    fetchBlogs(1, "", ""); // Reset to page 1, no category, no search
  }, [navigate, fetchBlogs, fetchStats]);

  // Handle pagination, category, and search changes
  useEffect(() => {
    fetchBlogs(1, category, searchTerm);
  }, [fetchBlogs, category, searchTerm]);

  const handleCreateBlog = () => {
    setIsCreateModalOpen(true);
  };

  const handleBlogCreated = () => {
    setIsCreateModalOpen(false);
    fetchBlogs(1, category, searchTerm); // Refresh with current filters
    fetchStats();
  };

  const handleBlogClick = (blogId) => {
    navigate(`/blogs/${blogId}`);
  };

  const handleCategoryChange = (selectedCategory) => {
    const newCategory = selectedCategory === "All" ? "" : selectedCategory;
    setCategory(newCategory);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchTerm("");
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      fetchBlogs(newPage, category, searchTerm);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="blog-list-page">
      <Navbar user={user} />

      <main className="blog-main">
        <div className="content-container">
          {/* Search and Create - FIXED */}
          <div className="actions-bar">
            <div className="search-box">
              <Search size={20} />
              <input
                type="text"
                placeholder="Search blogs by title, content, or category..."
                value={searchTerm}
                onChange={handleSearchChange}
              />
              {searchTerm && (
                <button
                  className="clear-search"
                  onClick={handleClearSearch}
                  type="button"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <button className="create-btn" onClick={handleCreateBlog}>
              <Plus size={20} />
              Create Blog
            </button>
          </div>

          {/* Welcome Message */}
          <div className="welcome-section">
            <h2>Welcome back, {user?.name}! 👋</h2>
            <p>
              Discover amazing stories and share your own experiences with our
              community.
            </p>
          </div>

          {/* Stats Overview */}
          <div className="stats-overview">
            <div className="stat-item">
              <BookOpen size={24} />
              <div>
                <h3>{stats.totalBlogs.toLocaleString()}</h3>
                <p>Total Blogs</p>
              </div>
            </div>
            <div className="stat-item">
              <TrendingUp size={24} />
              <div>
                <h3>{stats.totalViews.toLocaleString()}</h3>
                <p>Total Views</p>
              </div>
            </div>
            <div className="stat-item">
              <Heart size={24} />
              <div>
                <h3>{stats.totalLikes.toLocaleString()}</h3>
                <p>Total Likes</p>
              </div>
            </div>
          </div>

          {/* Category Filter */}
          <div className="category-filter">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`category-btn ${
                  category === cat || (cat === "All" && !category)
                    ? "active"
                    : ""
                }`}
                onClick={() => handleCategoryChange(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Blog Grid */}
          {loading ? (
            <div className="loading-blogs">
              <div className="loader"></div>
              <p>Loading blogs...</p>
            </div>
          ) : (
            <>
              <div className="blogs-grid">
                {blogs.length > 0 ? (
                  blogs.map((blog) => (
                    <article
                      key={blog.id || blog._id}
                      className="blog-card"
                      onClick={() => handleBlogClick(blog.id || blog._id)}
                    >
                      {blog.coverImage && (
                        <div className="blog-card-image">
                          <img
                            src={blog.coverImage}
                            alt={blog.title}
                            loading="lazy"
                          />
                        </div>
                      )}
                      <div className="blog-card-content">
                        <div className="blog-card-header">
                          <span className="blog-category">{blog.category}</span>
                          <h3>{blog.title}</h3>
                        </div>
                        <div className="blog-card-body">
                          <p>{blog.excerpt}</p>
                        </div>
                        <div className="blog-card-footer">
                          <div className="blog-meta">
                            <span className="author">
                              <User size={16} />
                              {blog.author || "Anonymous"}
                            </span>
                            <span className="date">
                              <Clock size={16} />
                              {blog.readTime || "5 min read"}
                            </span>
                          </div>
                          <div className="blog-stats">
                            <span className="stat-item-blog">
                              <Heart
                                size={16}
                                fill={blog.isLiked ? "currentColor" : "none"}
                              />
                              {blog.likes || 0}
                            </span>
                            <span className="stat-item-blog">
                              <MessageCircle size={16} />
                              {blog.comments || 0}
                            </span>
                            <span className="stat-item-blog">
                              <Eye size={16} />
                              {blog.views || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="no-blogs">
                    <BookOpen size={64} />
                    <h3>No blogs found</h3>
                    <p>
                      {searchTerm
                        ? "Try adjusting your search or create a new blog post."
                        : "Be the first to create a blog post!"}
                    </p>
                    <button
                      className="create-btn-empty"
                      onClick={handleCreateBlog}
                    >
                      <Plus size={20} />
                      Create Your First Blog
                    </button>
                  </div>
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <div className="page-numbers">
                    {[...Array(Math.min(totalPages, 5))].map((_, index) => {
                      const pageNum = Math.max(
                        1,
                        Math.min(currentPage - 2 + index, totalPages),
                      );
                      return (
                        <button
                          key={pageNum}
                          className={`page-number ${
                            currentPage === pageNum ? "active" : ""
                          }`}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    {totalPages > 5 && (
                      <>
                        <span>...</span>
                        <button
                          className="page-number"
                          onClick={() => handlePageChange(totalPages)}
                        >
                          {totalPages}
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Create Blog Modal */}
      <CreateBlogModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onBlogCreated={handleBlogCreated}
      />
    </div>
  );
};

export default BlogList;
