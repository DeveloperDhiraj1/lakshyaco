const express = require('express');
const {
  listNotes,
  uploadNote,
  deleteNote
} = require('../controllers/note.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { upload } = require('../services/upload.service');

const router = express.Router();

router.get('/course/:courseId', protect, listNotes);
router.post('/course/:courseId', protect, authorize('admin'), upload.single('file'), uploadNote);
router.delete('/:noteId', protect, authorize('admin'), deleteNote);

module.exports = router;
