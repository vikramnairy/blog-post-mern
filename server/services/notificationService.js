const Notification = require("../models/Notification");

class NotificationService {
  static async createNotification(
    recipientId,
    senderId,
    blogId,
    type,
    message,
    data = {},
  ) {
    try {
      if (recipientId.toString() === senderId.toString()) return;

      const notification = new Notification({
        recipient: recipientId,
        sender: senderId,
        blog: blogId,
        type,
        message,
        data,
      });
      await notification.save();

      console.log("✅ Notification created:", {
        type,
        recipient: recipientId,
        sender: senderId,
        message,
      });
    } catch (error) {
      console.error("❌ Notification error:", error);
    }
  }

  static async getUserNotifications(userId, limit = 20, page = 1) {
    try {
      const notifications = await Notification.find({ recipient: userId })
        .populate("sender", "name profilePicture")
        .populate("blog", "title")
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .lean();

      const unreadCount = await Notification.countDocuments({
        recipient: userId,
        read: false,
      });

      console.log(
        `📬 Fetched ${notifications.length} notifications for user ${userId}`,
      );
      console.log(`📭 Unread count: ${unreadCount}`);

      return { notifications, unreadCount };
    } catch (error) {
      console.error("❌ Error fetching notifications:", error);
      return { notifications: [], unreadCount: 0 };
    }
  }

  static async markAsRead(notificationId) {
    try {
      const notification = await Notification.findByIdAndUpdate(
        notificationId,
        { read: true },
        { new: true },
      );
      console.log("✅ Notification marked as read:", notificationId);
      return notification;
    } catch (error) {
      console.error("❌ Error marking notification as read:", error);
      return null;
    }
  }

  static async markAllAsRead(userId) {
    try {
      const result = await Notification.updateMany(
        { recipient: userId, read: false },
        { read: true },
      );
      console.log(
        `✅ Marked ${result.modifiedCount} notifications as read for user ${userId}`,
      );
      return result;
    } catch (error) {
      console.error("❌ Error marking all notifications as read:", error);
      return null;
    }
  }
}

module.exports = NotificationService;
