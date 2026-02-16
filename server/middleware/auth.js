const jwt = require("jsonwebtoken");
const User = require("../models/User");

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header("Authorization");
    console.log("Auth Header:", authHeader); // DEBUG

    if (!authHeader) {
      console.log("No Authorization header"); // DEBUG
      return res
        .status(401)
        .json({ message: "No token, authorization denied" });
    }

    const token = authHeader.replace("Bearer ", "");
    console.log("Extracted Token:", token.substring(0, 20) + "..."); // DEBUG

    if (!token) {
      console.log("No token found"); // DEBUG
      return res
        .status(401)
        .json({ message: "No token, authorization denied" });
    }

    // Verify token
    console.log("JWT_SECRET exists:", !!process.env.JWT_SECRET); // DEBUG
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Decoded token:", decoded); // DEBUG

    // Get user from database
    const user = await User.findById(decoded.id).select("-password");
    console.log("User found:", !!user); // DEBUG

    if (!user) {
      console.log("User not found in database"); // DEBUG
      return res.status(401).json({ message: "User not found" });
    }

    // Check if user is active
    if (!user.isActive) {
      console.log("User is not active"); // DEBUG
      return res.status(403).json({ message: "Account is deactivated" });
    }

    console.log("Auth successful for user:", user.email); // DEBUG
    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth Middleware Error:", error.message); // DEBUG
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token" });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired" });
    }
    res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = auth;
