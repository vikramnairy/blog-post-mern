// server/routes/notificationRoutes.js
const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const NotificationService = require("../services/notificationService");

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
router.get("/", auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await NotificationService.getUserNotifications(
      req.user.id,
      limit,
      page,
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// @desc    Mark single notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
router.patch("/:id/read", auth, async (req, res) => {
  try {
    await NotificationService.markAsRead(req.params.id);
    res.json({ message: "Notification marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
router.patch("/read-all", auth, async (req, res) => {
  try {
    await NotificationService.markAllAsRead(req.user.id);
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
