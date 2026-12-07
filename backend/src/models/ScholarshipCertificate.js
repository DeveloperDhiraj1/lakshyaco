const mongoose = require('mongoose');

const ScholarshipCertificateSchema = new mongoose.Schema({
  certificateId: { type: String, required: true, unique: true, index: true },
  scholarship: { type: mongoose.Schema.Types.ObjectId, ref: 'Scholarship', required: true, index: true },
  registration: { type: mongoose.Schema.Types.ObjectId, ref: 'ScholarshipRegistration', required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participantId: { type: String, required: true },
  studentName: { type: String, required: true },
  issuedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('ScholarshipCertificate', ScholarshipCertificateSchema);
