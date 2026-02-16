const express = require("express");
const router = express.Router();
const blogController = require("../controllers/blogController");
const authMiddleware = require("../middleware/auth");

// All routes require authentication
router.use(authMiddleware);

// Blog CRUD routes
router.get("/", blogController.getAllBlogs);
router.get("/my-blogs", blogController.getUserBlogs);
router.get("/stats", blogController.getBlogStats);
router.get("/:id", blogController.getBlogById);
router.post("/", blogController.createBlog);
router.put("/:id", blogController.updateBlog);
router.delete("/:id", blogController.deleteBlog);

// Like/Unlike routes
router.post("/:id/like", blogController.toggleLike);

// Comment routes
router.post("/:id/comment", blogController.addComment);
router.delete("/:id/comment/:commentId", blogController.deleteComment);

module.exports = router;
