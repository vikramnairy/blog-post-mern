const Blog = require("../models/Blog");
const User = require("../models/User");
const NotificationService = require("../services/notificationService");

const calculateReadTime = (content) => {
  const wordsPerMinute = 200;
  const wordCount = content.trim().split(/\s+/).length;
  const minutes = Math.ceil(wordCount / wordsPerMinute);
  return `${minutes} min read`;
};

exports.getAllBlogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || "";
    const category = req.query.category || "";

    let query = { isPublished: true };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { excerpt: { $regex: search, $options: "i" } },
        { content: { $regex: search, $options: "i" } },
      ];
    }

    if (category) {
      query.category = category;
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
      content: blog.content,
      category: blog.category,
      author: blog.authorName,
      authorId: blog.author._id,
      authorEmail: blog.author.email,
      authorPicture: blog.author.profilePicture,
      date: blog.createdAt,
      readTime: blog.readTime,
      likes: blog.likes.length,
      comments: blog.comments.length,
      views: blog.views,
      coverImage: blog.coverImage,
      tags: blog.tags,
      isFeatured: blog.isFeatured,
      isLiked: blog.likes.includes(req.user._id),
    }));

    res.json({
      blogs: formattedBlogs,
      currentPage: page,
      totalPages: Math.ceil(totalBlogs / limit),
      totalBlogs,
    });
  } catch (error) {
    console.error("Get All Blogs Error:", error);
    res.status(500).json({ message: "Failed to fetch blogs" });
  }
};

exports.getUserBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ author: req.user._id })
      .sort({ createdAt: -1 })
      .populate("author", "name email profilePicture")
      .lean();

    const formattedBlogs = blogs.map((blog) => ({
      id: blog._id,
      title: blog.title,
      excerpt: blog.excerpt,
      category: blog.category,
      author: blog.authorName,
      authorPicture: blog.author.profilePicture,
      date: blog.createdAt,
      readTime: blog.readTime,
      likes: blog.likes.length,
      comments: blog.comments.length,
      views: blog.views,
      isPublished: blog.isPublished,
      isFeatured: blog.isFeatured,
    }));

    res.json({ blogs: formattedBlogs });
  } catch (error) {
    console.error("Get User Blogs Error:", error);
    res.status(500).json({ message: "Failed to fetch your blogs" });
  }
};

exports.getBlogById = async (req, res) => {
  try {
    const blogId = req.params.id;
    const userId = req.user._id.toString();

    const blog = await Blog.findById(blogId)
      .populate("author", "name email profilePicture")
      .populate("comments.user", "name profilePicture");

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const recentView = blog.viewers.find(
      (viewer) =>
        viewer.ip === req.ip &&
        new Date() - new Date(viewer.timestamp) < 5 * 60 * 1000,
    );

    if (!recentView) {
      blog.views += 1;
      blog.viewers.push({
        user: userId,
        ip: req.ip,
        timestamp: new Date(),
      });
      await blog.save();

      if (blog.author._id.toString() !== userId) {
        const viewerUser = await User.findById(userId);
        await NotificationService.createNotification(
          blog.author._id,
          userId,
          blogId,
          "view",
          `${viewerUser.name} viewed your blog "${blog.title}"`,
          {
            blogTitle: blog.title,
            senderName: viewerUser.name,
          },
        );
      }
    }

    res.json({
      id: blog._id,
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      category: blog.category,
      author: {
        id: blog.author._id,
        name: blog.author.name || blog.authorName,
        email: blog.author.email,
        profilePicture: blog.author.profilePicture,
      },
      date: blog.createdAt,
      readTime: blog.readTime,
      likes: blog.likes.length,
      comments: blog.comments,
      views: blog.views,
      coverImage: blog.coverImage,
      tags: blog.tags,
      isLiked: blog.likes.includes(req.user._id),
      isAuthor: blog.author._id.toString() === userId,
    });
  } catch (error) {
    console.error("Get Blog By ID Error:", error);
    res.status(500).json({ message: "Failed to fetch blog" });
  }
};

exports.createBlog = async (req, res) => {
  try {
    const { title, content, excerpt, category, coverImage, tags } = req.body;

    if (!title || !content || !excerpt || !category) {
      return res
        .status(400)
        .json({ message: "All required fields must be filled" });
    }

    if (title.length > 200) {
      return res
        .status(400)
        .json({ message: "Title must be less than 200 characters" });
    }

    if (excerpt.length > 300) {
      return res
        .status(400)
        .json({ message: "Excerpt must be less than 300 characters" });
    }

    const validCategories = [
      "Technology",
      "Programming",
      "Web Development",
      "Backend",
      "Frontend",
      "Mobile",
      "DevOps",
      "Database",
      "AI/ML",
      "Other",
    ];

    if (!validCategories.includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }

    const readTime = calculateReadTime(content);

    const blog = new Blog({
      title,
      content,
      excerpt,
      category,
      author: req.user._id,
      authorName: req.user.name,
      readTime,
      coverImage: coverImage || "",
      tags: tags || [],
      viewers: [],
    });

    await blog.save();

    res.status(201).json({
      message: "Blog created successfully",
      blog: {
        id: blog._id,
        title: blog.title,
        excerpt: blog.excerpt,
        category: blog.category,
        readTime: blog.readTime,
      },
    });
  } catch (error) {
    console.error("Create Blog Error:", error);
    res.status(500).json({ message: "Failed to create blog" });
  }
};

exports.updateBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    if (blog.author.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You can only edit your own blogs" });
    }

    const { title, content, excerpt, category, coverImage, tags } = req.body;

    if (title) {
      if (title.length > 200) {
        return res
          .status(400)
          .json({ message: "Title must be less than 200 characters" });
      }
      blog.title = title;
    }

    if (content) {
      blog.content = content;
      blog.readTime = calculateReadTime(content);
    }

    if (excerpt) {
      if (excerpt.length > 300) {
        return res
          .status(400)
          .json({ message: "Excerpt must be less than 300 characters" });
      }
      blog.excerpt = excerpt;
    }

    if (category) blog.category = category;
    if (coverImage !== undefined) blog.coverImage = coverImage;
    if (tags) blog.tags = tags;

    await blog.save();

    res.json({
      message: "Blog updated successfully",
      blog: {
        id: blog._id,
        title: blog.title,
        excerpt: blog.excerpt,
        category: blog.category,
        readTime: blog.readTime,
      },
    });
  } catch (error) {
    console.error("Update Blog Error:", error);
    res.status(500).json({ message: "Failed to update blog" });
  }
};

exports.deleteBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    // Allow admin to delete any blog
    const isAdmin = req.user.role === "admin";
    const isAuthor = blog.author.toString() === req.user._id.toString();

    if (!isAdmin && !isAuthor) {
      return res
        .status(403)
        .json({ message: "You can only delete your own blogs" });
    }

    await Blog.findByIdAndDelete(req.params.id);

    res.json({ message: "Blog deleted successfully" });
  } catch (error) {
    console.error("Delete Blog Error:", error);
    res.status(500).json({ message: "Failed to delete blog" });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const userIndex = blog.likes.indexOf(req.user._id);
    const isLiking = userIndex === -1;

    if (userIndex > -1) {
      blog.likes.splice(userIndex, 1);
    } else {
      blog.likes.push(req.user._id);

      if (blog.author.toString() !== req.user._id.toString()) {
        const likerUser = await User.findById(req.user._id);
        await NotificationService.createNotification(
          blog.author,
          req.user._id,
          blog._id,
          "like",
          `${likerUser.name} liked your blog "${blog.title}"`,
          {
            blogTitle: blog.title,
            senderName: likerUser.name,
          },
        );
      }
    }

    await blog.save();

    res.json({
      message: userIndex > -1 ? "Blog unliked" : "Blog liked",
      likes: blog.likes.length,
      isLiked: isLiking,
    });
  } catch (error) {
    console.error("Toggle Like Error:", error);
    res.status(500).json({ message: "Failed to like/unlike blog" });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { comment } = req.body;

    if (!comment || comment.trim() === "") {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    blog.comments.push({
      user: req.user._id,
      userName: req.user.name,
      comment: comment.trim(),
    });

    await blog.save();

    if (blog.author.toString() !== req.user._id.toString()) {
      const commenterUser = await User.findById(req.user._id);
      await NotificationService.createNotification(
        blog.author,
        req.user._id,
        blog._id,
        "comment",
        `${commenterUser.name} commented on your blog "${blog.title}"`,
        {
          blogTitle: blog.title,
          senderName: commenterUser.name,
        },
      );
    }

    const populatedBlog = await Blog.findById(req.params.id).populate(
      "comments.user",
      "name profilePicture",
    );

    res.status(201).json({
      message: "Comment added successfully",
      comments: populatedBlog.comments,
      commentCount: populatedBlog.comments.length,
    });
  } catch (error) {
    console.error("Add Comment Error:", error);
    res.status(500).json({ message: "Failed to add comment" });
  }
};

// FIXED: deleteComment - replaced deprecated comment.remove() with pull method
// and added admin role check
exports.deleteComment = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const comment = blog.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isAdmin = req.user.role === "admin";
    const isCommentOwner = comment.user.toString() === req.user._id.toString();
    const isBlogAuthor = blog.author.toString() === req.user._id.toString();

    if (!isAdmin && !isCommentOwner && !isBlogAuthor) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this comment" });
    }

    // FIX: use pull instead of the deprecated .remove() method
    blog.comments.pull({ _id: req.params.commentId });
    await blog.save();

    res.json({
      message: "Comment deleted successfully",
      commentCount: blog.comments.length,
    });
  } catch (error) {
    console.error("Delete Comment Error:", error);
    res.status(500).json({ message: "Failed to delete comment" });
  }
};

exports.getBlogStats = async (req, res) => {
  try {
    const userBlogs = await Blog.find({ author: req.user._id });

    const totalBlogs = userBlogs.length;
    const totalViews = userBlogs.reduce((sum, blog) => sum + blog.views, 0);
    const totalLikes = userBlogs.reduce(
      (sum, blog) => sum + blog.likes.length,
      0,
    );
    const totalComments = userBlogs.reduce(
      (sum, blog) => sum + blog.comments.length,
      0,
    );

    res.json({
      totalBlogs,
      totalViews,
      totalLikes,
      totalComments,
    });
  } catch (error) {
    console.error("Get Blog Stats Error:", error);
    res.status(500).json({ message: "Failed to fetch blog statistics" });
  }
};
