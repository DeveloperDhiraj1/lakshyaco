const Note = require('../models/Note');
const Course = require('../models/Course');
const Purchase = require('../models/Purchase');
const { uploadToCloudinary } = require('../services/upload.service');

// Verify user has access to the course (admin, free course or active purchase).
const userHasCourseAccess = async (user, courseId) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const course = await Course.findById(courseId).select('price');
  if (!course) return false;
  if (course.price === 0) return true;
  const purchase = await Purchase.findOne({
    user: user._id, course: courseId, status: 'active'
  });
  return Boolean(purchase);
};

// List notes for a course (optionally filtered by lessonId via query)
exports.listNotes = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const access = await userHasCourseAccess(req.user, courseId);
    if (!access) {
      return res.status(403).json({ success: false, message: 'Purchase required' });
    }

    const filter = { course: courseId };
    if (req.query.lessonId) filter.lesson = req.query.lessonId;

    const notes = await Note.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: notes });
  } catch (error) { next(error); }
};

// Upload note (multipart with `file` field, or JSON with fileUrl) — admin only
exports.uploadNote = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can upload notes' });
    }
    const { courseId } = req.params;
    const course = await Course.findById(courseId).select('_id');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const { title, description, lessonId, fileUrl, fileName } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: 'title is required' });
    }

    let resolvedUrl = fileUrl;
    let resolvedName = fileName || '';
    let resolvedSize = 0;
    let resolvedType = '';

    if (req.file) {
      resolvedUrl = await uploadToCloudinary(req.file, req);
      resolvedName = req.file.originalname;
      resolvedSize = req.file.size;
      resolvedType = req.file.mimetype;
    }

    if (!resolvedUrl) {
      return res.status(400).json({ success: false, message: 'Provide a file or fileUrl' });
    }

    const note = await Note.create({
      course: courseId,
      lesson: lessonId || null,
      uploadedBy: req.user._id,
      uploaderName: req.user.name,
      uploaderRole: 'admin',
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      fileUrl: resolvedUrl,
      fileName: resolvedName,
      fileSize: resolvedSize,
      fileType: resolvedType
    });

    res.status(201).json({ success: true, data: note });
  } catch (error) { next(error); }
};

// Delete a note — admin only.
exports.deleteNote = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can delete notes' });
    }
    const note = await Note.findById(req.params.noteId);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }
    await note.deleteOne();
    res.status(200).json({ success: true, message: 'Note deleted' });
  } catch (error) { next(error); }
};
