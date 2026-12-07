const mongoose = require('mongoose');

const galleryItemSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    role: { type: String, default: '' },
    subject: { type: String, default: '' },
    experience: { type: String, default: '' },
    profileUrl: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 }
  },
  { _id: true, timestamps: true }
);

const posterSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    link: { type: String, default: '' },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 }
  },
  { _id: true, timestamps: true }
);

const SiteContentSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'site-content',
      unique: true,
      index: true
    },
    homeBanner: {
      enabled: { type: Boolean, default: true },
      isActive: { type: Boolean, default: true },
      deleted: { type: Boolean, default: false },
      startDate: { type: Date, default: null },
      endDate: { type: Date, default: null },
      badgeLabel: { type: String, default: 'Scholarship' },
      title: { type: String, default: 'LakshyaCo & Lakshya Co Scholarship Test 2026' },
      subtitle: {
        type: String,
        default: "Register now for India's online scholarship & talent search examination."
      },
      posterUrl: { type: String, default: '' },
      ctaLabel: { type: String, default: 'Register Now' },
      ctaLink: { type: String, default: '/scholarship/register' },
      secondaryCtaLabel: { type: String, default: 'Learn More' },
      secondaryCtaLink: { type: String, default: '/scholarship' }
    },
    promoPosters: [posterSchema],
    teacherGallery: [galleryItemSchema],
    studentGallery: [galleryItemSchema],
    studentDefaultsSeeded: { type: Boolean, default: false },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

const { buildDefaultStudentGallery } = require('../constants/defaultStudentSeeds');

SiteContentSchema.statics.getSingleton = async function () {
  let doc = await this.findOne({ singletonKey: 'site-content' });
  if (!doc) {
    doc = await this.create({
      singletonKey: 'site-content',
      studentGallery: buildDefaultStudentGallery(),
      studentDefaultsSeeded: true,
    });
  } else if (doc.studentGallery.length === 0 && !doc.studentDefaultsSeeded) {
    doc.studentGallery = buildDefaultStudentGallery();
    doc.studentDefaultsSeeded = true;
    await doc.save();
  }
  return doc;
};

module.exports = mongoose.model('SiteContent', SiteContentSchema);
