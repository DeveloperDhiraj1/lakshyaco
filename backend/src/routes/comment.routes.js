const express = require('express');
const {
  listComments,
  createComment,
  deleteComment,
  toggleLike
} = require('../controllers/comment.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/course/:courseId', protect, listComments);
router.post('/course/:courseId', protect, createComment);
router.delete('/:commentId', protect, deleteComment);
router.post('/:commentId/like', protect, toggleLike);

module.exports = router;
