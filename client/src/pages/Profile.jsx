import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  User,
  Mail,
  Calendar,
  Shield,
  CheckCircle,
  Edit,
  Save,
  X,
  Camera,
  FileText,
} from "lucide-react";
import Navbar from "../components/Navbar";
import "./Profile.css";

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

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      console.log("Fetching user profile...");
      const userData = JSON.parse(localStorage.getItem("user"));
      const token = localStorage.getItem("token");

      if (!userData || !token) {
        console.log("No user data or token, redirecting to home");
        navigate("/");
        return;
      }

      console.log("Fetching latest profile from backend...");
      const { data } = await API.get("/dashboard/user/me");
      console.log("Profile data received:", data.user);

      const updatedUser = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        bio: data.user.bio,
        profilePicture: data.user.profilePicture,
        role: data.user.role,
        emailVerified: data.user.emailVerified,
        createdAt: data.user.createdAt,
        isActive: data.user.isActive,
      };

      localStorage.setItem("user", JSON.stringify(updatedUser));

      setUser(data.user);
      setFormData({
        name: data.user.name || "",
        bio: data.user.bio || "",
      });
      setLoading(false);
    } catch (error) {
      console.error("Error fetching profile:", error);
      if (error.response?.status === 401) {
        console.log("Unauthorized, redirecting to home");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
      } else {
        setError("Failed to load profile. Please try again.");
        setLoading(false);
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    console.log("Image selected:", file);

    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size must be less than 5MB");
        console.error("Image too large:", file.size);
        return;
      }

      const validTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
      ];
      if (!validTypes.includes(file.type)) {
        setError("Only JPEG, PNG, GIF, and WebP images are allowed");
        console.error("Invalid file type:", file.type);
        return;
      }

      console.log("Image validation passed");
      setSelectedImage(file);

      const preview = URL.createObjectURL(file);
      console.log("Image preview created:", preview);
      setImagePreview(preview);
      setError("");
    }
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    console.log("=".repeat(60));
    console.log("SAVING PROFILE");
    console.log("=".repeat(60));

    if (!formData.name.trim()) {
      setError("Name is required");
      console.error("Validation failed: Name is required");
      return;
    }

    setSaving(true);

    try {
      console.log("Creating FormData...");
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name.trim());
      formDataToSend.append("bio", formData.bio.trim());

      if (selectedImage) {
        console.log("Appending image to FormData:", {
          name: selectedImage.name,
          size: selectedImage.size,
          type: selectedImage.type,
        });
        formDataToSend.append("profilePicture", selectedImage);
      } else {
        console.log("No image selected");
      }

      console.log("FormData contents:");
      for (let pair of formDataToSend.entries()) {
        console.log(`  ${pair[0]}:`, pair[1]);
      }

      console.log("Sending request to /dashboard/user/profile...");
      const { data } = await API.put(
        "/dashboard/user/profile",
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      console.log("Response received:", data);

      const updatedUser = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        bio: data.user.bio,
        profilePicture: data.user.profilePicture,
        role: data.user.role,
        emailVerified: data.user.emailVerified,
        createdAt: data.user.createdAt,
        isActive: data.user.isActive,
      };

      console.log("Updating localStorage with:", updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));

      setUser(data.user);
      setSuccess("Profile updated successfully!");
      setEditing(false);
      setSelectedImage(null);
      setImagePreview(null);

      console.log("=".repeat(60));
      console.log("PROFILE SAVED SUCCESSFULLY");
      console.log("=".repeat(60));

      setTimeout(() => setSuccess(""), 3000);

      window.dispatchEvent(new Event("storage"));

      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err) {
      console.error("=".repeat(60));
      console.error("SAVE PROFILE ERROR");
      console.error("=".repeat(60));
      console.error("Error:", err);
      console.error("Response:", err.response);
      console.error("Response data:", err.response?.data);
      console.error("=".repeat(60));

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to update profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    console.log("Canceling profile edit");
    setFormData({
      name: user.name || "",
      bio: user.bio || "",
    });
    setSelectedImage(null);
    setImagePreview(null);
    setEditing(false);
    setError("");
    setSuccess("");
  };

  const handleBack = () => {
    navigate(-1);
  };

  const getProfileImageUrl = () => {
    if (imagePreview) {
      console.log("Using image preview:", imagePreview);
      return imagePreview;
    }

    if (user?.profilePicture) {
      if (user.profilePicture.startsWith("http")) {
        console.log("Using external profile picture:", user.profilePicture);
        return user.profilePicture;
      }
      const localUrl = `http://localhost:5000${user.profilePicture}`;
      console.log("Using local profile picture:", localUrl);
      return localUrl;
    }

    console.log("No profile picture available");
    return null;
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} />
        <div className="profile-loading">
          <div className="loader"></div>
          <p>Loading profile...</p>
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Navbar user={user} />
        <div className="profile-loading">
          <div className="error-message">Failed to load profile</div>
        </div>
      </>
    );
  }

  return (
    <div className="profile-page">
      <Navbar user={user} />

      <main className="profile-main">
        <div className="profile-back-section">
          <button className="back-btn" onClick={handleBack} title="Go back">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Back
          </button>
        </div>

        <div className="profile-container">
          <div className="profile-card">
            <div className="profile-header">
              <div className="profile-avatar-section">
                <div className="profile-avatar-large">
                  {getProfileImageUrl() ? (
                    <img
                      src={getProfileImageUrl()}
                      alt={user.name}
                      onError={(e) => {
                        console.error("Image failed to load:", e.target.src);
                        e.target.style.display = "none";
                        e.target.parentElement.textContent = user?.name
                          ?.charAt(0)
                          .toUpperCase();
                      }}
                    />
                  ) : (
                    user?.name?.charAt(0).toUpperCase()
                  )}
                  {editing && (
                    <label className="avatar-upload-label">
                      <Camera size={24} />
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                        onChange={handleImageChange}
                        style={{ display: "none" }}
                      />
                    </label>
                  )}
                </div>
                {editing && (
                  <div className="avatar-edit-hint">
                    <Camera size={16} />
                    <span>
                      {selectedImage
                        ? `Selected: ${selectedImage.name}`
                        : "Click avatar to upload photo"}
                    </span>
                  </div>
                )}
              </div>

              <div className="profile-header-info">
                {!editing ? (
                  <>
                    <h1>{user.name}</h1>
                    <p className="profile-email">{user.email}</p>
                    {user.bio && <p className="profile-bio">{user.bio}</p>}
                    <div className="profile-badges">
                      {user.role === "admin" && (
                        <span className="badge admin">
                          <Shield size={16} />
                          Administrator
                        </span>
                      )}
                      {user.emailVerified && (
                        <span className="badge verified">
                          <CheckCircle size={16} />
                          Verified
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="editing-header">
                    <h2>Edit Profile</h2>
                    <p>Update your personal information</p>
                  </div>
                )}
              </div>

              {!editing && (
                <button
                  className="edit-profile-btn"
                  onClick={() => setEditing(true)}
                >
                  <Edit size={20} />
                  Edit Profile
                </button>
              )}
            </div>

            <div className="profile-body">
              {!editing ? (
                <div className="profile-info-grid">
                  <div className="info-item">
                    <div className="info-label">
                      <User size={18} />
                      <span>Full Name</span>
                    </div>
                    <div className="info-value">{user.name}</div>
                  </div>

                  <div className="info-item">
                    <div className="info-label">
                      <Mail size={18} />
                      <span>Email Address</span>
                    </div>
                    <div className="info-value">
                      {user.email}
                      <span className="email-note">(Cannot be changed)</span>
                    </div>
                  </div>

                  {user.bio && (
                    <div className="info-item">
                      <div className="info-label">
                        <FileText size={18} />
                        <span>Bio</span>
                      </div>
                      <div className="info-value">{user.bio}</div>
                    </div>
                  )}

                  <div className="info-item">
                    <div className="info-label">
                      <Shield size={18} />
                      <span>Account Type</span>
                    </div>
                    <div className="info-value">
                      {user.role === "admin" ? "Administrator" : "User"}
                    </div>
                  </div>

                  <div className="info-item">
                    <div className="info-label">
                      <Calendar size={18} />
                      <span>Member Since</span>
                    </div>
                    <div className="info-value">
                      {new Date(
                        user.createdAt || Date.now(),
                      ).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="profile-edit-form">
                  {error && <div className="error-message">{error}</div>}
                  {success && <div className="success-message">{success}</div>}

                  <div className="form-group">
                    <label htmlFor="name">
                      <User size={18} />
                      Full Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter your full name"
                      disabled={saving}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="bio">
                      <FileText size={18} />
                      Bio (Optional)
                    </label>
                    <textarea
                      id="bio"
                      name="bio"
                      value={formData.bio}
                      onChange={handleInputChange}
                      placeholder="Tell us about yourself..."
                      rows="4"
                      maxLength="500"
                      disabled={saving}
                    />
                    <span className="char-count">
                      {formData.bio.length}/500
                    </span>
                  </div>

                  <div className="info-notice">
                    <Mail size={18} />
                    <div>
                      <strong>Email: {user.email}</strong>
                      <p>
                        Email address cannot be changed for security reasons
                      </p>
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      className="cancel-btn"
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      <X size={20} />
                      Cancel
                    </button>
                    <button
                      className="save-btn"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      <Save size={20} />
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
