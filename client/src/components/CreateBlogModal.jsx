import React, { useState } from "react";
import { X, Image, Tag as TagIcon, Save, Loader } from "lucide-react";
import "./CreateBlogModal.css";

const CreateBlogModal = ({ isOpen, onClose, onBlogCreated }) => {
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    excerpt: "",
    category: "Technology",
    coverImage: "",
    tags: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const categories = [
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!formData.title.trim()) {
      setError("Title is required");
      return;
    }

    if (!formData.content.trim()) {
      setError("Content is required");
      return;
    }

    if (!formData.excerpt.trim()) {
      setError("Excerpt is required");
      return;
    }

    if (formData.excerpt.length > 300) {
      setError("Excerpt must be less than 300 characters");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/blogs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          tags: formData.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create blog");
      }

      // Reset form
      setFormData({
        title: "",
        content: "",
        excerpt: "",
        category: "Technology",
        coverImage: "",
        tags: "",
      });

      // Notify parent component
      if (onBlogCreated) {
        onBlogCreated(data.blog);
      }

      // Close modal
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="create-blog-modal-overlay" onClick={onClose}>
      <div
        className="create-blog-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="create-blog-modal-header">
          <h2>Create New Blog</h2>
          <button onClick={onClose} className="modal-close-btn">
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="create-blog-form">
          {/* Title */}
          <div className="form-group">
            <label htmlFor="title">
              Title <span className="required">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter blog title..."
              maxLength={200}
              disabled={loading}
            />
            <span className="char-count">{formData.title.length}/200</span>
          </div>

          {/* Category */}
          <div className="form-group">
            <label htmlFor="category">
              Category <span className="required">*</span>
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              disabled={loading}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Excerpt */}
          <div className="form-group">
            <label htmlFor="excerpt">
              Excerpt <span className="required">*</span>
            </label>
            <textarea
              id="excerpt"
              name="excerpt"
              value={formData.excerpt}
              onChange={handleChange}
              placeholder="Brief summary of your blog (max 300 characters)..."
              rows="3"
              maxLength={300}
              disabled={loading}
            />
            <span className="char-count">{formData.excerpt.length}/300</span>
          </div>

          {/* Content */}
          <div className="form-group">
            <label htmlFor="content">
              Content <span className="required">*</span>
            </label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              placeholder="Write your blog content here..."
              rows="12"
              disabled={loading}
            />
          </div>

          {/* Cover Image URL */}
          <div className="form-group">
            <label htmlFor="coverImage">
              <Image size={18} />
              Cover Image URL (Optional)
            </label>
            <input
              type="url"
              id="coverImage"
              name="coverImage"
              value={formData.coverImage}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
              disabled={loading}
            />
          </div>

          {/* Tags */}
          <div className="form-group">
            <label htmlFor="tags">
              <TagIcon size={18} />
              Tags (Optional)
            </label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              placeholder="Separate tags with commas (e.g., react, javascript, tutorial)"
              disabled={loading}
            />
          </div>

          {/* Error Message */}
          {error && <div className="error-message">{error}</div>}

          {/* Actions */}
          <div className="form-actions">
            <button
              type="button"
              onClick={onClose}
              className="cancel-btn"
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader size={18} className="spinner" />
                  Creating...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Create Blog
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBlogModal;
