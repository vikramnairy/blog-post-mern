const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

// ================== TOKEN GENERATOR ==================
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// ================== LOGIN ==================
exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (role && user.role !== role) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Account is deactivated" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Login failed" });
  }
};

// ================== GOOGLE CALLBACK ==================
exports.googleCallback = async (req, res) => {
  try {
    const user = req.user;

    // If passport didn't return user
    if (!user) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/auth/google/success?error=true`,
      );
    }

    const token = generateToken(user._id);

    const redirectURL = `${process.env.FRONTEND_URL}/auth/google/success?token=${token}`;

    console.log("Google Login Success → Redirect:", redirectURL);

    res.redirect(redirectURL);
  } catch (err) {
    console.error("Google Callback Error:", err);

    res.redirect(`${process.env.FRONTEND_URL}/auth/google/success?error=true`);
  }
};

// ================== GET CURRENT USER ==================
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    console.error("Get User Error:", error);
    res.status(500).json({ message: "Failed to fetch user" });
  }
};

// ================== OTP PLACEHOLDERS ==================
exports.sendOTP = async (req, res) => {
  res.json({ message: "OTP route working" });
};

exports.verifyOTP = async (req, res) => {
  res.json({ message: "Verify OTP working" });
};
