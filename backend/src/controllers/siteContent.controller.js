const SiteContent = require('../models/SiteContent');
const { uploadToCloudinary, deleteStoredFile } = require('../services/upload.service');

const toDateOrNull = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const sortGallery = (items = []) =>
  [...items]
    .filter((i) => i.active !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

const isHomeBannerVisible = (banner) => {
  if (!banner) return false;
  if (banner.deleted === true) return false;
  if (banner.enabled === false) return false;
  if (banner.isActive === false) return false;

  const now = Date.now();
  const startDate = banner.startDate ? new Date(banner.startDate).getTime() : null;
  const endDate = banner.endDate ? new Date(banner.endDate).getTime() : null;

  if (startDate && Number.isFinite(startDate) && now < startDate) return false;
  if (endDate && Number.isFinite(endDate) && now > endDate) return false;
  return true;
};

const sanitizeHomeBanner = (banner) => {
  if (!isHomeBannerVisible(banner)) return null;
  return banner;
};

const publicPayload = (doc) => ({
  homeBanner: sanitizeHomeBanner(doc.homeBanner),
  promoPosters: sortGallery(doc.promoPosters),
  teacherGallery: sortGallery(doc.teacherGallery),
  studentGallery: sortGallery(doc.studentGallery)
});

exports.getPublicSiteContent = async (req, res, next) => {
  try {
    const doc = await SiteContent.getSingleton();
    res.status(200).json({ success: true, data: publicPayload(doc) });
  } catch (error) {
    next(error);
  }
};

exports.getAdminSiteContent = async (req, res, next) => {
  try {
    const doc = await SiteContent.getSingleton();
    res.status(200).json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

exports.updateSiteContent = async (req, res, next) => {
  try {
    const doc = await SiteContent.getSingleton();
    const { homeBanner } = req.body;

    if (homeBanner && typeof homeBanner === 'object') {
      doc.homeBanner.enabled = homeBanner.enabled ?? doc.homeBanner.enabled;
      doc.homeBanner.isActive = homeBanner.isActive ?? doc.homeBanner.isActive;
      const shouldRestoreBanner = homeBanner.enabled === true || homeBanner.isActive === true || homeBanner.posterUrl !== undefined;
      doc.homeBanner.deleted = homeBanner.deleted !== undefined ? homeBanner.deleted : (shouldRestoreBanner ? false : doc.homeBanner.deleted);
      doc.homeBanner.startDate = homeBanner.startDate !== undefined ? toDateOrNull(homeBanner.startDate) : doc.homeBanner.startDate;
      doc.homeBanner.endDate = homeBanner.endDate !== undefined ? toDateOrNull(homeBanner.endDate) : doc.homeBanner.endDate;
      doc.homeBanner.badgeLabel = homeBanner.badgeLabel ?? doc.homeBanner.badgeLabel;
      doc.homeBanner.title = homeBanner.title ?? doc.homeBanner.title;
      doc.homeBanner.subtitle = homeBanner.subtitle ?? doc.homeBanner.subtitle;
      doc.homeBanner.ctaLabel = homeBanner.ctaLabel ?? doc.homeBanner.ctaLabel;
      doc.homeBanner.ctaLink = homeBanner.ctaLink ?? doc.homeBanner.ctaLink;
      doc.homeBanner.secondaryCtaLabel = homeBanner.secondaryCtaLabel ?? doc.homeBanner.secondaryCtaLabel;
      doc.homeBanner.secondaryCtaLink = homeBanner.secondaryCtaLink ?? doc.homeBanner.secondaryCtaLink;
      if (homeBanner.posterUrl !== undefined) doc.homeBanner.posterUrl = homeBanner.posterUrl;
    }

    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(200).json({ success: true, message: 'Site content updated', data: doc });
  } catch (error) {
    next(error);
  }
};

exports.uploadHomeBannerPoster = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }
    const imageUrl = await uploadToCloudinary(req.file, req);
    const doc = await SiteContent.getSingleton();
    doc.homeBanner.posterUrl = imageUrl;
    doc.homeBanner.deleted = false;
    doc.homeBanner.enabled = true;
    doc.homeBanner.isActive = true;
    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(200).json({
      success: true,
      message: 'Home banner poster uploaded',
      data: { posterUrl: imageUrl, homeBanner: doc.homeBanner }
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteHomeBannerPoster = async (req, res, next) => {
  try {
    const doc = await SiteContent.getSingleton();
    const currentPoster = doc.homeBanner?.posterUrl;
    if (!currentPoster) {
      return res.status(404).json({ success: false, message: 'Banner poster not found' });
    }

    doc.homeBanner.posterUrl = '';
    doc.homeBanner.enabled = false;
    doc.homeBanner.isActive = false;
    doc.homeBanner.deleted = true;
    doc.updatedBy = req.user?.id;
    await doc.save();

    await deleteStoredFile(currentPoster, req);

    res.status(200).json({
      success: true,
      message: 'Banner deleted successfully',
      data: { homeBanner: doc.homeBanner }
    });
  } catch (error) {
    next(error);
  }
};

exports.uploadPromoPoster = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }
    const { title = '', link = '' } = req.body;
    const imageUrl = await uploadToCloudinary(req.file, req);
    const doc = await SiteContent.getSingleton();

    doc.promoPosters.push({
      title,
      link,
      imageUrl,
      active: true,
      order: doc.promoPosters.length
    });
    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(201).json({
      success: true,
      message: 'Promo poster uploaded',
      data: doc.promoPosters[doc.promoPosters.length - 1]
    });
  } catch (error) {
    next(error);
  }
};

exports.uploadTeacherImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }
    const { name = '', role = 'Teacher', subject = '', experience = '', profileUrl = '' } = req.body;
    const imageUrl = await uploadToCloudinary(req.file, req);
    const doc = await SiteContent.getSingleton();

    doc.teacherGallery.push({
      name,
      role,
      subject,
      experience,
      profileUrl,
      imageUrl,
      active: true,
      order: doc.teacherGallery.length
    });
    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(201).json({
      success: true,
      message: 'Teacher image uploaded',
      data: doc.teacherGallery[doc.teacherGallery.length - 1]
    });
  } catch (error) {
    next(error);
  }
};

exports.uploadStudentImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }
    const { name = '', role = 'Student' } = req.body;
    const imageUrl = await uploadToCloudinary(req.file, req);
    const doc = await SiteContent.getSingleton();

    doc.studentGallery.push({
      name,
      role,
      imageUrl,
      active: true,
      order: doc.studentGallery.length
    });
    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(201).json({
      success: true,
      message: 'Student image uploaded',
      data: doc.studentGallery[doc.studentGallery.length - 1]
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteGalleryItem = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const fieldMap = {
      poster: 'promoPosters',
      teacher: 'teacherGallery',
      student: 'studentGallery'
    };
    const field = fieldMap[type];
    if (!field) {
      return res.status(400).json({ success: false, message: 'Invalid gallery type' });
    }

    const doc = await SiteContent.getSingleton();
    const before = doc[field].length;
    const item = doc[field].id(id);
    doc[field] = doc[field].filter((entry) => String(entry._id) !== String(id));

    if (doc[field].length === before || !item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    doc.updatedBy = req.user?.id;
    await doc.save();
    await deleteStoredFile(item.imageUrl, req);

    res.status(200).json({ success: true, message: 'Item removed' });
  } catch (error) {
    next(error);
  }
};

exports.toggleGalleryItem = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const fieldMap = {
      poster: 'promoPosters',
      teacher: 'teacherGallery',
      student: 'studentGallery'
    };
    const field = fieldMap[type];
    if (!field) {
      return res.status(400).json({ success: false, message: 'Invalid gallery type' });
    }

    const doc = await SiteContent.getSingleton();
    const item = doc[field].id(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    item.active = !item.active;
    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(200).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

exports.updateGalleryItem = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const fieldMap = {
      poster: 'promoPosters',
      teacher: 'teacherGallery',
      student: 'studentGallery'
    };
    const field = fieldMap[type];
    if (!field) {
      return res.status(400).json({ success: false, message: 'Invalid gallery type' });
    }

    const doc = await SiteContent.getSingleton();
    const item = doc[field].id(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const { name, role, subject, experience, profileUrl, title, link, active, order } = req.body;
    if (name !== undefined) item.name = name;
    if (role !== undefined) item.role = role;
    if (subject !== undefined) item.subject = subject;
    if (experience !== undefined) item.experience = experience;
    if (profileUrl !== undefined) item.profileUrl = profileUrl;
    if (title !== undefined) item.title = title;
    if (link !== undefined) item.link = link;
    if (active !== undefined) item.active = Boolean(active);
    if (order !== undefined) item.order = Number(order);

    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(200).json({ success: true, message: 'Updated', data: item });
  } catch (error) {
    next(error);
  }
};

exports.replaceGalleryImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    const { type, id } = req.params;
    const fieldMap = {
      poster: 'promoPosters',
      teacher: 'teacherGallery',
      student: 'studentGallery'
    };
    const field = fieldMap[type];
    if (!field) {
      return res.status(400).json({ success: false, message: 'Invalid gallery type' });
    }

    const imageUrl = await uploadToCloudinary(req.file, req);
    const doc = await SiteContent.getSingleton();
    const item = doc[field].id(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const previousImageUrl = item.imageUrl;
    item.imageUrl = imageUrl;
    doc.updatedBy = req.user?.id;
    await doc.save();
    await deleteStoredFile(previousImageUrl, req);

    res.status(200).json({
      success: true,
      message: 'Image replaced',
      data: item
    });
  } catch (error) {
    next(error);
  }
};

exports.seedDefaultStudents = async (req, res, next) => {
  try {
    const { replace = false } = req.body || {};
    const { buildDefaultStudentGallery } = require('../constants/defaultStudentSeeds');
    const doc = await SiteContent.getSingleton();

    if (replace || doc.studentGallery.length === 0) {
      doc.studentGallery = buildDefaultStudentGallery();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Student gallery is not empty. Send replace: true to overwrite all students.'
      });
    }

    doc.studentDefaultsSeeded = true;
    doc.updatedBy = req.user?.id;
    await doc.save();

    res.status(200).json({
      success: true,
      message: 'Default Indian student photos restored',
      data: doc.studentGallery
    });
  } catch (error) {
    next(error);
  }
};
