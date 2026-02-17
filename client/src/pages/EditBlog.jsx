import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Save,
  X,
  Plus,
  Tag,
  Image,
  FileText,
  AlignLeft,
  Layers,
} from "lucide-react";
import Navbar from "../components/Navbar";
import "./EditBlog.css";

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

const CATEGORIES = [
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

const EditBlog = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [tagInput, setTagInput] = useState("");
  const [imageError, setImageError] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    excerpt: "",
    content: "",
    category: "",
    coverImage: "",
    tags: [],
  });

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!userData || !token) {
      navigate("/");
      return;
    }

    setUser(userData);
    fetchBlog();
  }, [id]);

  const fetchBlog = async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/blogs/${id}`);

      // Check permission: only author or admin can edit
      const userData = JSON.parse(localStorage.getItem("user"));
      const isAdmin = userData?.role === "admin";
      const isAuthor = data.isAuthor;

      if (!isAdmin && !isAuthor) {
        alert("You are not authorized to edit this blog.");
        navigate(`/blogs/${id}`);
        return;
      }

      // Pre-fill every field from the existing blog
      setFormData({
        title: data.title || "",
        excerpt: data.excerpt || "",
        content: data.content || "",
        category: data.category || "",
        coverImage: data.coverImage || "",
        tags: data.tags || [],
      });
    } catch (error) {
      console.error("Error fetching blog:", error);
      alert("Failed to load blog for editing.");
      navigate("/blogs");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    // Reset image error when URL changes
    if (name === "coverImage") {
      setImageError(false);
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (!tag) return;
    if (formData.tags.includes(tag)) {
      setTagInput("");
      return;
    }
    if (formData.tags.length >= 10) {
      setErrors((prev) => ({ ...prev, tags: "Maximum 10 tags allowed" }));
      return;
    }
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
    setTagInput("");
    setErrors((prev) => ({ ...prev, tags: "" }));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 200) {
      newErrors.title = "Title must be under 200 characters";
    }

    if (!formData.excerpt.trim()) {
      newErrors.excerpt = "Excerpt is required";
    } else if (formData.excerpt.length > 300) {
      newErrors.excerpt = "Excerpt must be under 300 characters";
    }

    if (!formData.content.trim()) {
      newErrors.content = "Content is required";
    }

    if (!formData.category) {
      newErrors.category = "Category is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);
      await API.put(`/blogs/${id}`, formData);
      alert("Blog updated successfully!");
      navigate(`/blogs/${id}`);
    } catch (error) {
      console.error("Error updating blog:", error);
      const message = error.response?.data?.message || "Failed to update blog.";
      alert(message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate(`/blogs/${id}`);
  };

  const wordCount = formData.content.trim().split(/\s+/).filter(Boolean).length;

  if (loading) {
    return (
      <>
        <Navbar user={user} />
        <div className="edit-blog-loading">
          <div className="loader"></div>
          <p>Loading blog...</p>
        </div>
      </>
    );
  }

  return (
    <div className="edit-blog-page">
      <Navbar user={user} />

      <main className="edit-blog-main">
        <div className="edit-blog-container">
          {/* Header */}
          <div className="edit-blog-top-header">
            <button onClick={handleCancel} className="back-button">
              <ArrowLeft size={20} />
              Back to Blog
            </button>
            <h1 className="edit-blog-heading">Edit Blog</h1>
          </div>

          <form onSubmit={handleSubmit} className="edit-blog-form">
            {/* ── Title ── */}
            <div className="form-group">
              <label className="form-label">
                <FileText size={18} />
                Title <span className="required">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter blog title..."
                className={`form-input ${errors.title ? "input-error" : ""}`}
                maxLength={200}
              />
              <div className="input-meta">
                {errors.title ? (
                  <span className="error-text">{errors.title}</span>
                ) : (
                  <span />
                )}
                <span className="char-count">{formData.title.length}/200</span>
              </div>
            </div>

            {/* ── Category ── */}
            <div className="form-group">
              <label className="form-label">
                <Layers size={18} />
                Category <span className="required">*</span>
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={`form-select ${
                  errors.category ? "input-error" : ""
                }`}
              >
                <option value="">Select a category...</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <span className="error-text">{errors.category}</span>
              )}
            </div>

            {/* ── Excerpt ── */}
            <div className="form-group">
              <label className="form-label">
                <AlignLeft size={18} />
                Excerpt <span className="required">*</span>
              </label>
              <textarea
                name="excerpt"
                value={formData.excerpt}
                onChange={handleChange}
                placeholder="Write a short summary of your blog..."
                className={`form-textarea ${
                  errors.excerpt ? "input-error" : ""
                }`}
                rows={3}
                maxLength={300}
              />
              <div className="input-meta">
                {errors.excerpt ? (
                  <span className="error-text">{errors.excerpt}</span>
                ) : (
                  <span />
                )}
                <span className="char-count">
                  {formData.excerpt.length}/300
                </span>
              </div>
            </div>

            {/* ── Cover Image ── */}
            <div className="form-group">
              <label className="form-label">
                <Image size={18} />
                Cover Image URL <span className="optional">(optional)</span>
              </label>
              <input
                type="text"
                name="coverImage"
                value={formData.coverImage}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
                className="form-input"
              />
              {formData.coverImage && !imageError && (
                <div className="cover-image-preview">
                  <img
                    src={formData.coverImage}
                    alt="Cover preview"
                    onError={() => setImageError(true)}
                  />
                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, coverImage: "" }));
                      setImageError(false);
                    }}
                  >
                    <X size={16} />
                    Remove
                  </button>
                </div>
              )}
              {imageError && (
                <p className="image-error-text">
                  ⚠ Image URL could not be loaded. Check the URL and try again.
                </p>
              )}
            </div>

            {/* ── Tags ── */}
            <div className="form-group">
              <label className="form-label">
                <Tag size={18} />
                Tags <span className="optional">(optional, max 10)</span>
              </label>
              <div className="tags-input-wrapper">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="Type a tag and press Enter or Add..."
                  className="form-input"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="add-tag-btn"
                  disabled={!tagInput.trim()}
                >
                  <Plus size={18} />
                  Add
                </button>
              </div>
              {errors.tags && <span className="error-text">{errors.tags}</span>}
              {formData.tags.length > 0 && (
                <div className="tags-list">
                  {formData.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="remove-tag-btn"
                        aria-label={`Remove tag ${tag}`}
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* ── Content ── */}
            <div className="form-group">
              <label className="form-label">
                <FileText size={18} />
                Content <span className="required">*</span>
              </label>
              <textarea
                name="content"
                value={formData.content}
                onChange={handleChange}
                placeholder="Write your blog content here..."
                className={`form-textarea content-textarea ${
                  errors.content ? "input-error" : ""
                }`}
                rows={20}
              />
              <div className="input-meta">
                {errors.content ? (
                  <span className="error-text">{errors.content}</span>
                ) : (
                  <span />
                )}
                <span className="char-count">{wordCount} words</span>
              </div>
            </div>

            {/* ── Form Actions ── */}
            <div className="form-actions">
              <button
                type="button"
                onClick={handleCancel}
                className="cancel-btn"
                disabled={saving}
              >
                <X size={18} />
                Cancel
              </button>
              <button type="submit" className="save-btn" disabled={saving}>
                <Save size={18} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default EditBlog;
