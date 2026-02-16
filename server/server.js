require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const connectDB = require("./config/db");
const User = require("./models/User");
const bcrypt = require("bcryptjs");

// Import routes
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const blogRoutes = require("./routes/blogRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ SERVE STATIC FILES - ADD THIS BEFORE ROUTES
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Session configuration
app.use(
  session({
    secret: process.env.JWT_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      secure: process.env.NODE_ENV === "production",
    },
  }),
);

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Google OAuth Strategy (if configured)
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `http://localhost:${process.env.PORT || 5000}/api/auth/google/callback`,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await User.findOne({ googleId: profile.id });

          if (!user) {
            user = await User.findOne({ email: profile.emails[0].value });

            if (user) {
              user.googleId = profile.id;
              user.emailVerified = true;
              await user.save();
            } else {
              user = new User({
                googleId: profile.id,
                email: profile.emails[0].value,
                name: profile.displayName,
                role: "user",
                emailVerified: true,
                profilePicture: profile.photos[0]?.value || "",
              });
              await user.save();
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      },
    ),
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });
}

// Create default admin user
const createDefaultAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: "admin" });

    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(
        process.env.ADMIN_PASSWORD || "Admin@123",
        salt,
      );

      const admin = new User({
        name: "Admin",
        email: process.env.ADMIN_EMAIL || "admin@bloghub.com",
        password: hashedPassword,
        role: "admin",
        emailVerified: true,
      });

      await admin.save();
      console.log("\n" + "=".repeat(60));
      console.log("✅ DEFAULT ADMIN USER CREATED");
      console.log("=".repeat(60));
      console.log(`📧 Email: ${admin.email}`);
      console.log(`🔑 Password: ${process.env.ADMIN_PASSWORD || "Admin@123"}`);
      console.log("=".repeat(60) + "\n");
    }
  } catch (error) {
    console.error("❌ Error creating default admin:", error.message);
  }
};

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/notifications", notificationRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "BlogHub API Server",
    version: "1.0.0",
    status: "running",
    database: "MongoDB Atlas",
  });
});

// Test upload endpoint
app.get("/test-upload", (req, res) => {
  const uploadsPath = path.join(__dirname, "uploads/profiles");
  const exists = require("fs").existsSync(uploadsPath);
  res.json({
    uploadsDirectory: uploadsPath,
    exists: exists,
    files: exists ? require("fs").readdirSync(uploadsPath) : [],
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handling
app.use((err, req, res, next) => {
  console.error("Server Error:", err);
  res.status(500).json({
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log("\n" + "=".repeat(60));
  console.log("🚀 BLOGHUB SERVER STARTED");
  console.log("=".repeat(60));
  console.log(`🌐 Server: http://localhost:${PORT}`);
  console.log(`📊 Database: MongoDB Atlas`);
  console.log(`🔗 CORS: ${process.env.CORS_ORIGIN}`);
  console.log(`📁 Uploads: ${path.join(__dirname, "uploads")}`);
  console.log("=".repeat(60) + "\n");

  await createDefaultAdmin();
});

module.exports = app;
