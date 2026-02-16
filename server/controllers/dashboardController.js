const User = require("../models/User");
const Blog = require("../models/Blog");
const path = require("path");
const fs = require("fs");

// @desc    Get admin dashboard statistics
// @route   GET /api/dashboard/admin
// @access  Private (Admin only)
exports.getAdminDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: "user" });

    const activeUsers = await User.countDocuments({
      role: "user",
      isActive: true,
    });

    const totalBlogs = await Blog.countDocuments();

    const totalAdmins = await User.countDocuments({ role: "admin" });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const newUsersThisMonth = await User.countDocuments({
      role: "user",
      createdAt: { $gte: startOfMonth },
    });

    const recentUsers = await User.find({ role: "user" })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name email createdAt isActive emailVerified profilePicture")
      .lean();

    const totalViews = await Blog.aggregate([
      { $group: { _id: null, total: { $sum: "$views" } } },
    ]);

    const totalLikes = await Blog.aggregate([
      { $project: { likesCount: { $size: "$likes" } } },
      { $group: { _id: null, total: { $sum: "$likesCount" } } },
    ]);

    const totalComments = await Blog.aggregate([
      { $project: { commentsCount: { $size: "$comments" } } },
      { $group: { _id: null, total: { $sum: "$commentsCount" } } },
    ]);

    res.json({
      stats: {
        totalUsers,
        activeUsers,
        totalBlogs,
        totalAdmins,
        newUsersThisMonth,
        totalViews: totalViews[0]?.total || 0,
        totalLikes: totalLikes[0]?.total || 0,
        totalComments: totalComments[0]?.total || 0,
      },
      recentUsers,
    });
  } catch (error) {
    console.error("Get Admin Dashboard Error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
};

// @desc    Get all users with pagination
// @route   GET /api/dashboard/admin/users
// @access  Private (Admin only)
exports.getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const users = await User.find({ role: "user" })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-password -otp -otpExpires")
      .lean();

    const totalUsers = await User.countDocuments({ role: "user" });

    res.json({
      users,
      currentPage: page,
      totalPages: Math.ceil(totalUsers / limit),
      totalUsers,
    });
  } catch (error) {
    console.error("Get All Users Error:", error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

// @desc    Delete user
// @route   DELETE /api/dashboard/admin/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot delete admin users" });
    }

    if (user.profilePicture && !user.profilePicture.startsWith("http")) {
      const imagePath = path.join(__dirname, "..", user.profilePicture);
      console.log("Attempting to delete profile picture:", imagePath);
      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath);
          console.log("Profile picture deleted successfully");
        } catch (err) {
          console.error("Error deleting profile picture:", err);
        }
      }
    }

    await Blog.deleteMany({ author: req.params.id });

    await User.findByIdAndDelete(req.params.id);

    res.json({ message: "User and their blogs deleted successfully" });
  } catch (error) {
    console.error("Delete User Error:", error);
    res.status(500).json({ message: "Failed to delete user" });
  }
};

// @desc    Toggle user active status
// @route   PATCH /api/dashboard/admin/users/:id/toggle-status
// @access  Private (Admin only)
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot modify admin status" });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error("Toggle User Status Error:", error);
    res.status(500).json({ message: "Failed to update user status" });
  }
};

// @desc    Get user dashboard data
// @route   GET /api/dashboard/user
// @access  Private (User only)
exports.getUserDashboard = async (req, res) => {
  try {
    const userBlogs = await Blog.find({ author: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const totalBlogs = await Blog.countDocuments({ author: req.user._id });
    const totalViews = await Blog.aggregate([
      { $match: { author: req.user._id } },
      { $group: { _id: null, total: { $sum: "$views" } } },
    ]);

    const totalLikes = await Blog.aggregate([
      { $match: { author: req.user._id } },
      { $project: { likesCount: { $size: "$likes" } } },
      { $group: { _id: null, total: { $sum: "$likesCount" } } },
    ]);

    const totalComments = await Blog.aggregate([
      { $match: { author: req.user._id } },
      { $project: { commentsCount: { $size: "$comments" } } },
      { $group: { _id: null, total: { $sum: "$commentsCount" } } },
    ]);

    res.json({
      stats: {
        totalBlogs,
        totalViews: totalViews[0]?.total || 0,
        totalLikes: totalLikes[0]?.total || 0,
        totalComments: totalComments[0]?.total || 0,
      },
      recentBlogs: userBlogs,
    });
  } catch (error) {
    console.error("Get User Dashboard Error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
};

// @desc    Get current user profile
// @route   GET /api/dashboard/user/me
// @access  Private
exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "-password -otp -otpExpires -emailChangeToken -emailChangeExpires",
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        bio: user.bio || "",
        profilePicture: user.profilePicture,
        role: user.role,
        createdAt: user.createdAt,
        emailVerified: user.emailVerified,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    console.error("Get Current User Error:", error);
    res.status(500).json({ message: "Failed to fetch user profile" });
  }
};

// @desc    Update user profile (name, bio, profile picture only)
// @route   PUT /api/dashboard/user/profile
// @access  Private (User only)
exports.updateProfile = async (req, res) => {
  try {
    const { name, bio } = req.body;

    console.log("=".repeat(60));
    console.log("📝 UPDATE PROFILE REQUEST");
    console.log("=".repeat(60));
    console.log("User ID:", req.user._id);
    console.log("Body:", { name, bio });
    console.log(
      "File:",
      req.file
        ? {
            fieldname: req.file.fieldname,
            originalname: req.file.originalname,
            filename: req.file.filename,
            size: req.file.size,
            path: req.file.path,
          }
        : "No file uploaded",
    );
    console.log("=".repeat(60));

    const user = await User.findById(req.user._id);

    if (!user) {
      console.log("❌ User not found");
      return res.status(404).json({ message: "User not found" });
    }

    console.log("✅ User found:", user.email);

    if (name && name.trim()) {
      user.name = name.trim();
      console.log("✅ Name updated to:", user.name);
    }

    if (bio !== undefined) {
      user.bio = bio.trim().substring(0, 500);
      console.log("✅ Bio updated to:", user.bio);
    }

    if (req.file) {
      console.log("📸 Processing profile picture upload...");
      console.log("File uploaded:", req.file.filename);
      console.log("File path:", req.file.path);

      if (user.profilePicture && !user.profilePicture.startsWith("http")) {
        const oldImagePath = path.join(__dirname, "..", user.profilePicture);
        console.log("🗑️ Checking for old profile picture:", oldImagePath);

        if (fs.existsSync(oldImagePath)) {
          try {
            fs.unlinkSync(oldImagePath);
            console.log("✅ Old profile picture deleted successfully");
          } catch (err) {
            console.error(
              "❌ Error deleting old profile picture:",
              err.message,
            );
          }
        } else {
          console.log(
            "ℹ️ Old profile picture not found (may have been deleted)",
          );
        }
      }

      user.profilePicture = `/uploads/profiles/${req.file.filename}`;
      console.log("✅ New profile picture path set:", user.profilePicture);
    } else {
      console.log("ℹ️ No file uploaded, keeping existing profile picture");
    }

    await user.save();
    console.log("✅ User saved to database");

    const updatedUserData = {
      id: user._id,
      name: user.name,
      email: user.email,
      bio: user.bio,
      profilePicture: user.profilePicture,
      role: user.role,
      createdAt: user.createdAt,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
    };

    console.log("=".repeat(60));
    console.log("✅ PROFILE UPDATE SUCCESSFUL");
    console.log("Updated data:", updatedUserData);
    console.log("=".repeat(60));

    res.json({
      message: "Profile updated successfully",
      user: updatedUserData,
    });
  } catch (error) {
    console.error("=".repeat(60));
    console.error("❌ UPDATE PROFILE ERROR");
    console.error("=".repeat(60));
    console.error("Error:", error);
    console.error("Stack:", error.stack);
    console.error("=".repeat(60));

    res.status(500).json({
      message: "Failed to update profile",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// @desc    Get all blogs (Admin view)
// @route   GET /api/dashboard/admin/blogs
// @access  Private (Admin only)
exports.getAllBlogsAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || "";
    const status = req.query.status;

    let query = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { authorName: { $regex: search, $options: "i" } },
      ];
    }

    if (status === "published") {
      query.isPublished = true;
    } else if (status === "draft") {
      query.isPublished = false;
    }

    const blogs = await Blog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "name email profilePicture")
      .lean();

    const totalBlogs = await Blog.countDocuments(query);

    const formattedBlogs = blogs.map((blog) => ({
      id: blog._id,
      title: blog.title,
      excerpt: blog.excerpt,
      category: blog.category,
      authorName: blog.authorName,
      authorEmail: blog.author?.email || "N/A",
      date: blog.createdAt,
      views: blog.views,
      likes: blog.likes.length,
      comments: blog.comments.length,
      isPublished: blog.isPublished,
    }));

    res.json({
      blogs: formattedBlogs,
      currentPage: page,
      totalPages: Math.ceil(totalBlogs / limit),
      totalBlogs,
    });
  } catch (error) {
    console.error("Get All Blogs Admin Error:", error);
    res.status(500).json({ message: "Failed to fetch blogs" });
  }
};

// @desc    Delete blog (Admin)
// @route   DELETE /api/dashboard/admin/blogs/:id
// @access  Private (Admin only)
exports.deleteBlogAdmin = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    await Blog.findByIdAndDelete(req.params.id);

    res.json({ message: "Blog deleted successfully" });
  } catch (error) {
    console.error("Delete Blog Admin Error:", error);
    res.status(500).json({ message: "Failed to delete blog" });
  }
};

// @desc    Toggle blog published status (Admin)
// @route   PATCH /api/dashboard/admin/blogs/:id/toggle-publish
// @access  Private (Admin only)
exports.toggleBlogPublishStatus = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    blog.isPublished = !blog.isPublished;
    await blog.save();

    res.json({
      message: `Blog ${blog.isPublished ? "published" : "unpublished"} successfully`,
      isPublished: blog.isPublished,
    });
  } catch (error) {
    console.error("Toggle Blog Publish Status Error:", error);
    res.status(500).json({ message: "Failed to update blog status" });
  }
};
