import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const GoogleAuthSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get("token");
    const error = searchParams.get("error");

    if (error) {
      alert("Google authentication failed. Please try again.");
      navigate("/");
      return;
    }

    if (token) {
      // Store token
      localStorage.setItem("token", token);

      // Fetch user data
      fetch("http://localhost:5000/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.user) {
            localStorage.setItem("user", JSON.stringify(data.user));

            // Redirect based on role
            if (data.user.role === "admin") {
              window.location.href = "/admin/dashboard";
            } else {
              window.location.href = "/blogs";
            }
          } else {
            throw new Error("User data not found");
          }
        })
        .catch((err) => {
          console.error("Error fetching user:", err);
          alert("Authentication failed. Please try again.");
          localStorage.removeItem("token");
          navigate("/");
        });
    } else {
      navigate("/");
    }
  }, [searchParams, navigate]);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
        gap: "1.5rem",
        background: "linear-gradient(135deg, #00CED1 0%, #20B2AA 100%)",
      }}
    >
      <div
        style={{
          border: "5px solid white",
          borderRadius: "50%",
          borderTop: "5px solid transparent",
          width: "60px",
          height: "60px",
          animation: "spin 1s linear infinite",
        }}
      ></div>
      <h2 style={{ color: "white", fontSize: "1.5rem", fontWeight: "600" }}>
        Completing Google Sign In...
      </h2>
      <p style={{ color: "white", opacity: 0.9 }}>
        Please wait while we redirect you
      </p>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default GoogleAuthSuccess;
