const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const authMiddleware = require("../middleware/auth");
const adminAuthMiddleware = require("../middleware/adminAuth");
const upload = require("../middleware/upload");

// User dashboard routes (protected)
router.get("/user", authMiddleware, dashboardController.getUserDashboard);
router.get("/user/me", authMiddleware, dashboardController.getCurrentUser);

// Profile update with file upload - UPDATED
router.put(
  "/user/profile",
  authMiddleware,
  upload.single("profilePicture"),
  dashboardController.updateProfile,
);

// Admin dashboard routes (admin only)
router.get(
  "/admin",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.getAdminDashboard,
);

router.get(
  "/admin/users",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.getAllUsers,
);

router.delete(
  "/admin/users/:id",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.deleteUser,
);

router.patch(
  "/admin/users/:id/toggle-status",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.toggleUserStatus,
);

// Admin blog management routes
router.get(
  "/admin/blogs",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.getAllBlogsAdmin,
);

router.delete(
  "/admin/blogs/:id",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.deleteBlogAdmin,
);

router.patch(
  "/admin/blogs/:id/toggle-publish",
  authMiddleware,
  adminAuthMiddleware,
  dashboardController.toggleBlogPublishStatus,
);

module.exports = router;
