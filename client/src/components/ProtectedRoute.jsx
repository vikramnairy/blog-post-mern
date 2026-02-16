import React from "react";
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children, role }) => {
  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");

  // Parse user safely
  let user = null;
  try {
    user = userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error("Error parsing user data:", error);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  }

  // Check if user is authenticated
  if (!token || !user || !user.role) {
    console.log("Not authenticated, redirecting to home");
    return <Navigate to="/" replace />;
  }

  // If no specific role is required, allow any authenticated user
  if (!role) {
    console.log(`Access granted for any role: ${user.role}`);
    return children;
  }

  // Check if user has the required role
  if (user.role !== role) {
    console.log(`User role ${user.role} does not match required role ${role}`);
    // Redirect based on actual role
    if (user.role === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    } else {
      return <Navigate to="/blogs" replace />;
    }
  }

  console.log(`Access granted for role: ${user.role}`);
  // If authenticated and has correct role, render the children
  return children;
};

export default ProtectedRoute;
