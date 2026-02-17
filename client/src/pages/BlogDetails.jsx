import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Eye,
  Clock,
  Calendar,
  Tag,
  Share2,
  Edit,
  Trash2,
  Send,
  User,
} from "lucide-react";
import Navbar from "../components/Navbar";
import "./BlogDetails.css";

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

const BlogDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [deletingComment, setDeletingComment] = useState(null);

  // Profile picture URL helper
  const getAvatarUrl = useCallback((profilePicture) => {
    if (!profilePicture) return null;
    if (profilePicture.startsWith("http")) return profilePicture;
    if (profilePicture.startsWith("/uploads/")) {
      return `http://localhost:5000${profilePicture}`;
    }
    return profilePicture;
  }, []);

  // Reusable Avatar Component
  const Avatar = ({
    profilePicture,
    name,
    size = 40,
    className = "",
    fallbackIcon = null,
  }) => {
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
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "flex";
            }}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              borderRadius: "50%",
            }}
          />
        ) : null}
        <div
          className="avatar-fallback"
          style={{ display: avatarUrl ? "none" : "flex" }}
        >
          {fallbackIcon || initials}
        </div>
      </div>
    );
  };

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!userData || !token) {
      navigate("/");
      return;
    }

    setUser(userData);
    fetchBlogDetails();
  }, [id]);

  const fetchBlogDetails = async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/blogs/${id}`);
      console.log("Blog data:", data);
      setBlog(data);
      setIsLiked(data.isLiked);
      setLikeCount(data.likes);
    } catch (error) {
      console.error("Error fetching blog:", error);
      if (error.response?.status === 404) {
        alert("Blog not found");
        navigate("/blogs");
      }
    } finally {
      setLoading(false);
    }
  };

  // ✅ BACK BUTTON HANDLER
  const handleBack = () => {
    const userData = JSON.parse(localStorage.getItem("user"));
    if (userData?.role === "admin") {
      navigate("/admin/dashboard");
    } else {
      navigate("/blogs");
    }
  };

  const handleLike = async () => {
    try {
      const { data } = await API.post(`/blogs/${id}/like`);
      setIsLiked(data.isLiked);
      setLikeCount(data.likes);
    } catch (error) {
      console.error("Error liking blog:", error);
      alert("Failed to like/unlike blog");
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      setSubmittingComment(true);
      const { data } = await API.post(`/blogs/${id}/comment`, {
        comment: commentText,
      });
      console.log("Comment added:", data);
      setBlog((prev) => ({ ...prev, comments: data.comments }));
      setCommentText("");
    } catch (error) {
      console.error("Error adding comment:", error);
      alert("Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  // ✅ FIXED DELETE COMMENT
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Are you sure you want to delete this comment?")) {
      return;
    }

    console.log("Deleting comment:", commentId);
    setDeletingComment(commentId);

    try {
      await API.delete(`/blogs/${id}/comment/${commentId}`);
      console.log("Comment deleted successfully");

      // ✅ Update state by filtering out deleted comment
      setBlog((prev) => ({
        ...prev,
        comments: prev.comments.filter(
          (c) => c._id !== commentId && c.id !== commentId,
        ),
      }));
    } catch (error) {
      console.error("Error deleting comment:", error);
      console.error("Error response:", error.response?.data);
      alert(
        error.response?.data?.message ||
          "Failed to delete comment. Please try again.",
      );
    } finally {
      setDeletingComment(null);
    }
  };

  const handleEdit = () => {
    navigate(`/blogs/edit/${id}`);
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete this blog? This action cannot be undone.",
      )
    ) {
      return;
    }

    try {
      await API.delete(`/blogs/${id}`);
      alert("Blog deleted successfully");
      const userData = JSON.parse(localStorage.getItem("user"));
      if (userData?.role === "admin") {
        navigate("/admin/dashboard");
      } else {
        navigate("/blogs");
      }
    } catch (error) {
      console.error("Error deleting blog:", error);
      alert("Failed to delete blog");
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator
        .share({ title: blog.title, text: blog.excerpt, url })
        .catch((err) => console.log("Error sharing:", err));
    } else {
      navigator.clipboard.writeText(url);
      alert("Link copied to clipboard!");
    }
  };

  // ✅ FIXED: Check if current user can delete comment
  const canDeleteComment = (comment) => {
    if (!user) return false;

    const userId = user.id || user._id;
    const commentUserId =
      comment.user?._id || comment.user?.id || comment.userId;

    console.log("Can delete check:", {
      userId,
      commentUserId,
      isAuthor: blog?.isAuthor,
      userRole: user.role,
    });

    // Admin can delete any comment
    if (user.role === "admin") return true;

    // Blog author can delete any comment on their blog
    if (blog?.isAuthor) return true;

    // Comment owner can delete their own comment
    if (commentUserId && userId) {
      return String(commentUserId) === String(userId);
    }

    return false;
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} />
        <div className="blog-details-loading">
          <div className="loader"></div>
          <p>Loading blog...</p>
        </div>
      </>
    );
  }

  if (!blog) {
    return (
      <>
        <Navbar user={user} />
        <div className="blog-details-error">
          <h2>Blog not found</h2>
          <button onClick={handleBack} className="back-button">
            <ArrowLeft size={20} />
            Go Back
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="blog-details-page">
      <Navbar user={user} />

      <main className="blog-details-main">
        <div className="blog-details-container">
          {/* ✅ BACK BUTTON */}
          <button onClick={handleBack} className="back-button">
            <ArrowLeft size={20} />
            {user?.role === "admin" ? "Back to Dashboard" : "Back to Blogs"}
          </button>

          {/* Blog Header */}
          <header className="blog-details-header">
            <div className="blog-category-badge">{blog.category}</div>
            <h1 className="blog-title">{blog.title}</h1>

            {/* Author & Meta Info */}
            <div className="blog-meta-info">
              <div className="author-info">
                <Avatar
                  profilePicture={blog.author?.profilePicture}
                  name={blog.author?.name}
                  size={48}
                  className="author-avatar"
                />
                <div className="author-details">
                  <p className="author-name">{blog.author?.name}</p>
                  <div className="meta-items">
                    <span className="meta-item">
                      <Calendar size={16} />
                      {new Date(blog.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                    <span className="meta-item">
                      <Clock size={16} />
                      {blog.readTime}
                    </span>
                    <span className="meta-item">
                      <Eye size={16} />
                      {blog.views} views
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="blog-actions">
                <button
                  className={`action-btn like-btn ${isLiked ? "liked" : ""}`}
                  onClick={handleLike}
                >
                  <Heart size={20} fill={isLiked ? "currentColor" : "none"} />
                  {likeCount}
                </button>
                <button className="action-btn" onClick={handleShare}>
                  <Share2 size={20} />
                  Share
                </button>
                {(blog.isAuthor || user?.role === "admin") && (
                  <>
                    {blog.isAuthor && (
                      <button
                        className="action-btn edit-btn"
                        onClick={handleEdit}
                      >
                        <Edit size={20} />
                        Edit
                      </button>
                    )}
                    <button
                      className="action-btn delete-btn"
                      onClick={handleDelete}
                    >
                      <Trash2 size={20} />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Cover Image */}
          {blog.coverImage && (
            <div className="blog-cover-image">
              <img src={blog.coverImage} alt={blog.title} />
            </div>
          )}

          {/* Blog Content */}
          <article className="blog-content">
            <div className="blog-text">
              {blog.content
                .split("\n")
                .map((paragraph, index) =>
                  paragraph.trim() ? <p key={index}>{paragraph}</p> : null,
                )}
            </div>
          </article>

          {/* Tags */}
          {blog.tags && blog.tags.length > 0 && (
            <div className="blog-tags">
              <Tag size={20} />
              {blog.tags.map((tag, index) => (
                <span key={index} className="tag">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Comments Section */}
          <section className="comments-section">
            <h2 className="comments-title">
              <MessageCircle size={24} />
              Comments ({blog.comments?.length || 0})
            </h2>

            {/* Add Comment Form */}
            <form onSubmit={handleAddComment} className="add-comment-form">
              <div className="comment-input-group">
                <Avatar
                  profilePicture={user?.profilePicture}
                  name={user?.name}
                  size={40}
                  className="current-user-avatar"
                />
                <textarea
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows="3"
                  disabled={submittingComment}
                />
              </div>
              <button
                type="submit"
                className="submit-comment-btn"
                disabled={submittingComment || !commentText.trim()}
              >
                <Send size={18} />
                {submittingComment ? "Posting..." : "Post Comment"}
              </button>
            </form>

            {/* Comments List */}
            <div className="comments-list">
              {blog.comments?.length > 0 ? (
                blog.comments.map((comment) => (
                  <div key={comment._id || comment.id} className="comment-item">
                    <Avatar
                      profilePicture={comment.user?.profilePicture}
                      name={comment.userName}
                      size={40}
                      className="comment-avatar"
                      fallbackIcon={<User size={20} />}
                    />
                    <div className="comment-content">
                      <div className="comment-header">
                        <span className="comment-author">
                          {comment.userName}
                        </span>
                        <span className="comment-date">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="comment-text">{comment.comment}</p>

                      {/* ✅ FIXED: Delete comment button with proper check */}
                      {canDeleteComment(comment) && (
                        <button
                          className="delete-comment-btn"
                          onClick={() =>
                            handleDeleteComment(comment._id || comment.id)
                          }
                          disabled={
                            deletingComment === (comment._id || comment.id)
                          }
                        >
                          <Trash2 size={16} />
                          {deletingComment === (comment._id || comment.id)
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-comments">
                  <MessageCircle size={48} />
                  <p>No comments yet. Be the first to comment!</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default BlogDetails;
