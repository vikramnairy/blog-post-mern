import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  X,
  Menu,
  BookOpen,
  Users,
  Shield,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import "./Welcome.css";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

/* ---------------- MODAL ---------------- */
const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button onClick={onClose} className="close-btn" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

/* ---------------- LOGIN FORM (USER ONLY) ---------------- */
const LoginForm = ({ onLoginSuccess, openRegister }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await API.post("/auth/login", {
        email,
        password,
        role: "user",
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      onLoginSuccess(data.user.role);
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = "http://localhost:5000/api/auth/google";
  };

  return (
    <div className="auth-form">
      <form onSubmit={handleLogin} className="form-fields">
        <div className="input-group">
          <input
            type="email"
            placeholder="Email"
            value={email}
            required
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="input-group">
          <input
            type="password"
            placeholder="Password"
            value={password}
            required
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && <div className="error-message">{error}</div>}

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="divider">
        <span>OR</span>
      </div>

      <button
        className="google-btn"
        onClick={handleGoogleLogin}
        disabled={loading}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" className="google-icon">
          <path
            fill="#4285F4"
            d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
          />
          <path
            fill="#34A853"
            d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"
          />
          <path
            fill="#FBBC05"
            d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707 0-.593.102-1.17.282-1.709V4.958H.957C.347 6.173 0 7.548 0 9c0 1.452.348 2.827.957 4.042l3.007-2.335z"
          />
          <path
            fill="#EA4335"
            d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
          />
        </svg>
        Continue with Google
      </button>

      <p className="switch-text">
        Don't have an account?{" "}
        <span className="link" onClick={openRegister}>
          Register
        </span>
      </p>
    </div>
  );
};

/* ---------------- REGISTER FORM WITH OTP ---------------- */
const RegisterForm = ({ backToLogin }) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validatePassword = (pwd) => {
    const hasLetter = /[a-zA-Z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    const isLongEnough = pwd.length >= 8;

    if (!isLongEnough) {
      return "Password must be at least 8 characters long";
    }
    if (!hasLetter || !hasNumber) {
      return "Password must contain both letters and numbers";
    }
    return null;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setLoading(true);

    try {
      await API.post("/auth/send-otp", {
        name,
        email,
        password,
      });

      setMsg("OTP sent to your email. Please check your inbox.");
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);

    try {
      await API.post("/auth/verify-otp", {
        email,
        otp,
        name,
        password,
      });

      setMsg("Registration successful! Redirecting to login...");
      setTimeout(backToLogin, 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError("");
    setMsg("");
    setLoading(true);

    try {
      await API.post("/auth/send-otp", {
        name,
        email,
        password,
      });
      setMsg("OTP resent successfully!");
    } catch (err) {
      setError("Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = () => {
    window.location.href = "http://localhost:5000/api/auth/google";
  };

  if (step === 1) {
    return (
      <div className="auth-form">
        <form onSubmit={handleRegister} className="form-fields">
          <div className="input-group">
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="input-group">
            <input
              type="email"
              placeholder="Email"
              value={email}
              required
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-group">
            <input
              type="password"
              placeholder="Password (8+ chars, alphanumeric)"
              value={password}
              required
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="password-requirements">
            <small>
              Password must:
              <ul>
                <li>Be at least 8 characters long</li>
                <li>Contain both letters and numbers</li>
              </ul>
            </small>
          </div>

          {error && <div className="error-message">{error}</div>}
          {msg && <div className="success-message">{msg}</div>}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? "Sending OTP..." : "Continue"}
          </button>
        </form>

        <div className="divider">
          <span>OR</span>
        </div>

        <button
          className="google-btn"
          onClick={handleGoogleRegister}
          disabled={loading}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            className="google-icon"
          >
            <path
              fill="#4285F4"
              d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
            />
            <path
              fill="#34A853"
              d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"
            />
            <path
              fill="#FBBC05"
              d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707 0-.593.102-1.17.282-1.709V4.958H.957C.347 6.173 0 7.548 0 9c0 1.452.348 2.827.957 4.042l3.007-2.335z"
            />
            <path
              fill="#EA4335"
              d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
            />
          </svg>
          Sign up with Google
        </button>

        <p className="switch-text">
          Already have an account?{" "}
          <span className="link" onClick={backToLogin}>
            Login
          </span>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleVerifyOTP} className="auth-form">
      <p className="otp-info">
        We've sent a verification code to <strong>{email}</strong>
      </p>

      <div className="input-group">
        <input
          type="text"
          placeholder="Enter 6-digit OTP"
          value={otp}
          required
          maxLength={6}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
        />
      </div>

      {error && <div className="error-message">{error}</div>}
      {msg && <div className="success-message">{msg}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? "Verifying..." : "Verify OTP"}
      </button>

      <button
        type="button"
        className="resend-btn"
        onClick={handleResendOTP}
        disabled={loading}
      >
        Resend OTP
      </button>

      <p className="switch-text">
        <span className="link" onClick={() => setStep(1)}>
          ← Back to registration
        </span>
      </p>
    </form>
  );
};

/* ---------------- ADMIN LOGIN FORM ---------------- */
const AdminLoginForm = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await API.post("/auth/login", {
        email,
        password,
        role: "admin",
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      onLoginSuccess(data.user.role);
    } catch (err) {
      setError(err.response?.data?.message || "Admin login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleAdminLogin} className="auth-form form-fields">
      <div className="admin-badge">
        <Shield size={24} />
        <span>Admin Access Only</span>
      </div>

      <div className="input-group">
        <input
          type="email"
          placeholder="Admin Email"
          value={email}
          required
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="input-group">
        <input
          type="password"
          placeholder="Admin Password"
          value={password}
          required
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      {error && <div className="error-message">{error}</div>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? "Logging in..." : "Admin Login"}
      </button>
    </form>
  );
};

/* ---------------- MAIN WELCOME PAGE ---------------- */
const Welcome = () => {
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLoginSuccess = (role) => {
    setLoginOpen(false);
    setAdminLoginOpen(false);

    if (role === "admin") {
      navigate("/admin/dashboard");
    } else {
      navigate("/blogs");
    }
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      setMenuOpen(false);
    }
  };

  return (
    <div className="welcome-page">
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="nav-logo">
            <BookOpen size={28} />
            <span>BlogHub</span>
          </div>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <Menu size={24} />
          </button>

          <ul className={`nav-links ${menuOpen ? "active" : ""}`}>
            <li>
              <a onClick={() => scrollToSection("home")}>Home</a>
            </li>
            <li>
              <a onClick={() => scrollToSection("features")}>Features</a>
            </li>
            <li>
              <a onClick={() => scrollToSection("about")}>About</a>
            </li>
            <li>
              <a onClick={() => scrollToSection("contact")}>Contact</a>
            </li>
          </ul>

          <div className="nav-buttons">
            <button className="btn-login" onClick={() => setLoginOpen(true)}>
              Login
            </button>
            <button
              className="btn-signup"
              onClick={() => setRegisterOpen(true)}
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section id="home" className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Welcome to BlogHub</h1>
          <p className="hero-subtitle">
            Discover inspiring stories, share your experiences, and connect with
            writers from around the world.
          </p>
          <div className="hero-buttons">
            <button
              className="btn-primary"
              onClick={() => setRegisterOpen(true)}
            >
              Get Started
            </button>
            <button
              className="btn-secondary"
              onClick={() => scrollToSection("features")}
            >
              Learn More
            </button>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="features-section">
        <h2 className="section-title">Why Choose BlogHub?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <BookOpen size={40} />
            </div>
            <h3>Rich Content</h3>
            <p>
              Create and publish beautiful blogs with our intuitive editor and
              rich formatting options.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <Users size={40} />
            </div>
            <h3>Community Driven</h3>
            <p>
              Connect with like-minded writers and readers. Build your audience
              and engage with followers.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <Shield size={40} />
            </div>
            <h3>Secure Platform</h3>
            <p>
              Your content is safe with us. Enterprise-grade security and
              reliable infrastructure.
            </p>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="about-section">
        <div className="about-content">
          <h2 className="section-title">About BlogHub</h2>
          <p>
            BlogHub is more than just a blogging platform. We're a community of
            passionate writers, storytellers, and readers who believe in the
            power of words to inspire, educate, and connect.
          </p>
          <p>
            Whether you're sharing your travel adventures, professional
            insights, creative fiction, or personal experiences, BlogHub
            provides the perfect space to express yourself and reach an engaged
            audience.
          </p>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="contact-section">
        <h2 className="section-title">Get In Touch</h2>
        <div className="contact-grid">
          <div className="contact-card">
            <Mail size={32} />
            <h4>Email Us</h4>
            <p>support@bloghub.com</p>
          </div>

          <div className="contact-card">
            <Phone size={32} />
            <h4>Call Us</h4>
            <p>+1 (555) 123-4567</p>
          </div>

          <div className="contact-card">
            <MapPin size={32} />
            <h4>Visit Us</h4>
            <p>123 Blog Street, NY 10001</p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-logo">
            <BookOpen size={24} />
            <span>BlogHub</span>
          </div>
          <p>&copy; 2024 BlogHub. All rights reserved.</p>
          <button
            className="admin-link"
            onClick={() => setAdminLoginOpen(true)}
          >
            Admin Portal
          </button>
        </div>
      </footer>

      {/* MODALS */}
      <Modal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        title="Login to Your Account"
      >
        <LoginForm
          onLoginSuccess={handleLoginSuccess}
          openRegister={() => {
            setLoginOpen(false);
            setRegisterOpen(true);
          }}
        />
      </Modal>

      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Create Your Account"
      >
        <RegisterForm
          backToLogin={() => {
            setRegisterOpen(false);
            setLoginOpen(true);
          }}
        />
      </Modal>

      <Modal
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        title="Admin Login"
      >
        <AdminLoginForm onLoginSuccess={handleLoginSuccess} />
      </Modal>
    </div>
  );
};

export default Welcome;
