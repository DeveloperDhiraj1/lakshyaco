const mongoose = require('mongoose');

const LibraryDownloadSchema = new mongoose.Schema({
  resource: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LibraryResource',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  ip: {
    type: String,
    default: ''
  },
  userAgent: {
    type: String,
    default: ''
  }
}, { timestamps: true });

LibraryDownloadSchema.index({ resource: 1, createdAt: -1 });
LibraryDownloadSchema.index({ user: 1, resource: 1, createdAt: -1 });

module.exports = mongoose.model('LibraryDownload', LibraryDownloadSchema);
