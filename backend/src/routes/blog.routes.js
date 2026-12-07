const express = require('express');
const {
  listBlogs,
  getBlogBySlug,
  getCategories,
  adminListBlogs,
  adminGetBlog,
  createBlog,
  updateBlog,
  togglePublish,
  deleteBlog
} = require('../controllers/blog.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

// Public routes
router.get('/', listBlogs);
router.get('/categories', getCategories);

// Admin / teacher routes (must come before /:slug catch-all)
router.get('/admin/list', protect, authorize('admin', 'teacher'), adminListBlogs);
router.get('/admin/:id', protect, authorize('admin', 'teacher'), adminGetBlog);
router.post('/', protect, authorize('admin', 'teacher'), createBlog);
router.put('/:id', protect, authorize('admin', 'teacher'), updateBlog);
router.patch('/:id/toggle', protect, authorize('admin', 'teacher'), togglePublish);
router.delete('/:id', protect, authorize('admin', 'teacher'), deleteBlog);

// Public single-blog by slug (last so it doesn't shadow above paths)
router.get('/:slug', getBlogBySlug);

module.exports = router;
