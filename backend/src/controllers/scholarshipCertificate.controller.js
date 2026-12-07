const crypto = require('crypto');
const Scholarship = require('../models/Scholarship');
const ScholarshipCertificate = require('../models/ScholarshipCertificate');
const ScholarshipRegistration = require('../models/ScholarshipRegistration');

const makeCertificateId = () => `SNT-CERT-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

exports.getOrCreateCertificate = async (registration, scholarship) => {
  if (!scholarship.certificateEnabled || !registration.user || !registration.scholarshipId) return null;
  let certificate = await ScholarshipCertificate.findOne({ registration: registration._id });
  if (!certificate) {
    certificate = await ScholarshipCertificate.create({
      certificateId: makeCertificateId(),
      scholarship: scholarship._id,
      registration: registration._id,
      user: registration.user,
      participantId: registration.scholarshipId,
      studentName: registration.fullName
    });
  }
  return certificate;
};

exports.verifyCertificate = async (req, res, next) => {
  try {
    const certificate = await ScholarshipCertificate.findOne({ certificateId: req.params.certificateId })
      .populate('scholarship', 'title');
    if (!certificate) return res.status(404).json({ success: false, message: 'Certificate not found' });
    res.json({
      success: true,
      data: {
        certificateId: certificate.certificateId,
        title: certificate.scholarship?.title,
        studentName: certificate.studentName,
        participantId: certificate.participantId,
        issuedAt: certificate.issuedAt
      }
    });
  } catch (error) { next(error); }
};
