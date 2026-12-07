const ExamNotification = require('../models/ExamNotification');
const ExamReminder = require('../models/ExamReminder');
const Notification = require('../models/Notification');
const DEFAULT_FEEDS = [
  'https://biharhelp.in/feed/',
  'https://news.google.com/rss/search?q=government+exam+recruitment+India&hl=en-IN&gl=IN&ceid=IN:en',
  'https://news.google.com/rss/search?q=BTSC+SSC+Railway+recruitment&hl=en-IN&gl=IN&ceid=IN:en'
];

const clean = (value) => (value === undefined || value === null ? value : String(value).trim());
const decodeXmlEntities = (value = '') => String(value)
  .replace(/&#(\d+);/g, (match, code) => {
    const point = Number(code);
    return point <= 0x10ffff ? String.fromCodePoint(point) : match;
  })
  .replace(/&#x([0-9a-f]+);/gi, (match, code) => {
    const point = parseInt(code, 16);
    return point <= 0x10ffff ? String.fromCodePoint(point) : match;
  })
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const sanitizeArticleHtml = (value = '') => decodeXmlEntities(value)
  .replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|noscript|svg|math|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  .replace(/<\s*(script|style|iframe|object|embed|form|input|button|textarea|select|noscript|svg|math|template)\b[^>]*\/?>/gi, '')
  .replace(/\s+on[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
  .replace(/\s+(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '')
  .slice(0, 100000);
const fullArticleText = (value = '') => decodeXmlEntities(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const articleText = (value = '') => fullArticleText(value).slice(0, 1000);
const plainArticleText = (value = '') => fullArticleText(value);
const htmlLinks = (html = '') => [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
  .map(([, href, label]) => ({ href: decodeXmlEntities(href).trim(), label: articleText(label).toLowerCase() }))
  .filter(({ href }) => /^https?:\/\//i.test(href) && !/biharhelp\.in/i.test(href));
const articleLinks = (html) => {
  const links = htmlLinks(html);
  const notification = links.find(({ href, label }) => /notification|admit|advertisement|official notice|pdf|download|विज्ञप्ति|अधिसूचना/i.test(`${label} ${href}`));
  const apply = links.find(({ href, label }) => /apply|application|registration|online form|आवेदन|रजिस्टर/i.test(`${label} ${href}`));
  return { officialUrl: apply?.href || links[0]?.href, notificationUrl: notification?.href };
};
const parseDate = (value) => {
  const match = String(value).match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b|\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)\s*,?\s*(20\d{2})\b/i);
  if (!match) return undefined;
  if (match[1]) return new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])));
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const hindiMonths = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const month = match[5].slice(0, 3).toLowerCase();
  const monthIndex = hindiMonths.indexOf(match[5]) >= 0 ? hindiMonths.indexOf(match[5]) : months.indexOf(month);
  return new Date(Date.UTC(Number(match[6]), monthIndex, Number(match[4])));
};
const articleDates = (html) => {
  const text = fullArticleText(html);
  const find = (pattern) => parseDate(text.match(pattern)?.[0]);
  return {
    applicationStart: find(/(?:application|online).{0,100}?(?:start|begin|commenc|शुरू|आरंभ).{0,80}?\d{1,2}[./-]\d{1,2}[./-]20\d{2}/i) || find(/(?:आवेदन|फॉर्म).{0,100}?(?:शुरू|आरंभ).{0,80}?\d{1,2}\s+\S+\s+20\d{2}/i),
    applicationEnd: find(/(?:last date|closing date|deadline|अंतिम तिथि|अंतिम तारीख|आवेदन की अंतिम).{0,100}?\d{1,2}[./-]\d{1,2}[./-]20\d{2}/i) || find(/(?:last date|deadline|अंतिम).{0,100}?\d{1,2}\s+\S+\s+20\d{2}/i),
    examDate: find(/(?:exam date|examination date|परीक्षा तिथि|परीक्षा की तारीख).{0,100}?\d{1,2}[./-]\d{1,2}[./-]20\d{2}/i) || find(/(?:exam date|परीक्षा).{0,100}?\d{1,2}\s+\S+\s+20\d{2}/i)
  };
};
const feeRows = (value) => Array.isArray(value) ? value.map(row => ({ category: clean(row.category), amount: clean(row.amount), note: clean(row.note) })).filter(row => row.category || row.amount || row.note) : [];
const payload = (body, sourceType = 'manual') => ({
  title: clean(body.title), organization: clean(body.organization), category: clean(body.category) || 'Government',
  description: clean(body.description), articleContent: sanitizeArticleHtml(body.articleContent || body.content || body.article), applicationStart: body.applicationStart || undefined,
  vacancies: clean(body.vacancies), ageLimit: clean(body.ageLimit), selectionProcess: clean(body.selectionProcess),
  syllabus: clean(body.syllabus), howToApply: clean(body.howToApply), sourceVerifiedAt: body.sourceVerifiedAt || undefined,
  applicationEnd: body.applicationEnd || undefined, examDate: body.examDate || undefined,
  officialUrl: clean(body.officialUrl || body.applyUrl || body.applyLink), applyUrl: clean(body.applyUrl || body.officialUrl || body.applyLink), notificationUrl: clean(body.notificationUrl), fee: clean(body.fee || body.applicationFee), feeDetails: feeRows(body.feeDetails || body.feeBreakdown),
  eligibility: clean(body.eligibility), editorialReviewed: body.editorialReviewed === true,
  sourceUrl: clean(body.sourceUrl), status: body.status || 'draft', sourceType
});

const publicationReadinessIssues = (body) => {
  const issues = [];
  if (String(body.description || '').trim().length < 60) issues.push('Add a useful original summary (at least 60 characters).');
  if (plainArticleText(body.articleContent || body.content || body.article).length < 300) issues.push('Add a substantial, exam-specific article (at least 300 characters).');
  if (!(body.sourceUrl || body.officialUrl || body.applyUrl || body.notificationUrl)) issues.push('Add an official/source URL so readers can verify the notice.');
  if (!body.sourceVerifiedAt) issues.push('Record when the official information was last verified.');
  const feeCount = feeRows(body.feeDetails || body.feeBreakdown).length;
  const factCount = [body.vacancies, body.ageLimit, body.eligibility, body.selectionProcess, body.syllabus, body.howToApply,
    body.applicationStart, body.applicationEnd, body.examDate, feeCount > 0].filter(value => String(value || '').trim()).length;
  if (factCount < 2) issues.push('Add at least two verified exam-specific facts (for example eligibility, dates, fee, vacancies, or selection process).');
  if (body.editorialReviewed !== true) issues.push('Confirm that you verified the facts and added original reader-focused guidance.');
  return issues;
};

exports.publicationReadinessIssues = publicationReadinessIssues;

exports.listPublic = async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 12, 50);
    const filter = { status: 'published', $or: [{ applicationEnd: { $gte: new Date() } }, { applicationEnd: null }] };
    if (req.query.category) filter.category = req.query.category;
    const data = await ExamNotification.find(filter).sort({ applicationEnd: 1, createdAt: -1 }).limit(limit).lean();
    res.json({ success: true, data });
  } catch (e) { next(e); }
};

exports.getPublicById = async (req, res, next) => {
  try {
    const data = await ExamNotification.findOne({ _id: req.params.id, status: 'published' }).lean();
    if (!data) return res.status(404).json({ success: false, message: 'Notification not found' });
    if (data.articleContent) data.description = data.articleContent;
    res.json({ success: true, data });
  } catch (e) { next(e); }
};

exports.adminList = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) filter.$or = [{ title: new RegExp(req.query.search, 'i') }, { organization: new RegExp(req.query.search, 'i') }];
    const data = await ExamNotification.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, data });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    if (req.body.status === 'published') {
      const issues = publicationReadinessIssues(req.body);
      if (issues.length) return res.status(400).json({ success: false, message: 'This article is not ready to publish.', issues });
    }
    const nextPayload = payload(req.body);
    if (nextPayload.status === 'published') nextPayload.publishedAt = new Date();
    const data = await ExamNotification.create(nextPayload);
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
};
exports.update = async (req, res, next) => {
  try {
    const existing = await ExamNotification.findById(req.params.id).select('status publishedAt');
    if (!existing) return res.status(404).json({ success: false, message: 'Notification not found' });
    const nextPayload = payload(req.body);
    if (nextPayload.status === 'published' && existing.status !== 'published') {
      const issues = publicationReadinessIssues(req.body);
      if (issues.length) return res.status(400).json({ success: false, message: 'This article is not ready to publish.', issues });
      nextPayload.publishedAt = new Date();
    } else if (nextPayload.status === 'published') {
      nextPayload.publishedAt = existing.publishedAt || new Date();
    }
    const data = await ExamNotification.findByIdAndUpdate(req.params.id, nextPayload, { new: true, runValidators: true });
    res.json({ success: true, data });
  } catch (e) { next(e); }
};
exports.remove = async (req, res, next) => {
  try { await ExamNotification.findByIdAndDelete(req.params.id); res.json({ success: true }); } catch (e) { next(e); }
};

// Stores a personal reminder two days before the application deadline. If the
// deadline is closer than that, the reminder is delivered on the next worker run.
exports.toggleReminder = async (req, res, next) => {
  try {
    const exam = await ExamNotification.findOne({ _id: req.params.id, status: 'published' }).select('_id title applicationEnd');
    if (!exam) return res.status(404).json({ success: false, message: 'Exam notification not found' });
    if (!exam.applicationEnd) return res.status(400).json({ success: false, message: 'This notification does not have an application deadline yet' });

    const existing = await ExamReminder.findOne({ user: req.user._id, examNotification: exam._id });
    if (existing) {
      await existing.deleteOne();
      return res.json({ success: true, enabled: false, message: 'Reminder removed' });
    }

    const deadline = new Date(exam.applicationEnd);
    const reminderDate = new Date(deadline.getTime() - (2 * 24 * 60 * 60 * 1000));
    const remindAt = reminderDate > new Date() ? reminderDate : new Date();
    const reminder = await ExamReminder.create({ user: req.user._id, examNotification: exam._id, remindAt });
    res.status(201).json({ success: true, enabled: true, data: reminder, message: 'Application deadline reminder set' });
  } catch (error) { next(error); }
};

exports.myReminders = async (req, res, next) => {
  try {
    const data = await ExamReminder.find({ user: req.user._id }).select('examNotification remindAt').lean();
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

exports.sendDueReminders = async () => {
  const due = await ExamReminder.find({ notifiedAt: null, remindAt: { $lte: new Date() } })
    .populate('examNotification', 'title applicationEnd status')
    .limit(500);
  if (!due.length) return 0;

  const notifications = due
    .filter((reminder) => reminder.examNotification && reminder.examNotification.status === 'published')
    .map((reminder) => ({
      recipient: reminder.user,
      type: 'exam_reminder',
      title: `Application deadline approaching: ${reminder.examNotification.title}`,
      message: `The application deadline is ${new Date(reminder.examNotification.applicationEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}. Complete your form before the last date.`,
      link: `/exam-notifications/${reminder.examNotification._id}`,
      metadata: { examNotification: reminder.examNotification._id }
    }));
  if (notifications.length) await Notification.insertMany(notifications, { ordered: false });
  await ExamReminder.updateMany({ _id: { $in: due.map((reminder) => reminder._id) } }, { $set: { notifiedAt: new Date() } });
  return notifications.length;
};

// Imports RSS/Atom feeds configured in EXAM_NOTIFICATION_FEEDS. Imported items stay draft for admin review.
exports.syncFeeds = async (req, res, next) => {
  try {
    const urls = process.env.EXAM_NOTIFICATION_FEEDS
      ? process.env.EXAM_NOTIFICATION_FEEDS.split(',').map(s => s.trim()).filter(Boolean)
      : DEFAULT_FEEDS;
    let imported = 0;
    for (const url of urls) {
      const response = await fetch(url);
      if (!response.ok) continue;
      const xml = await response.text();
      const entries = [...xml.matchAll(/<(?:item|entry)[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi)].map(m => m[1]);
      for (const entry of entries) {
        const read = (tag) => (entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').trim();
        const title = decodeXmlEntities(read('title')); const link = decodeXmlEntities(read('link') || entry.match(/href=["']([^"']+)["']/i)?.[1] || '');
        if (!title) continue;
        const externalId = `${url}::${title}`;
        const encodedArticle = sanitizeArticleHtml(read('content:encoded'));
        const summary = articleText(read('description') || read('summary'));
        const links = articleLinks(encodedArticle);
        const dates = articleDates(encodedArticle);
        const update = {
          lastSyncedAt: new Date(),
          ...(encodedArticle ? { articleContent: encodedArticle } : {}),
          ...(summary ? { description: summary } : {}),
          ...(links.officialUrl ? { officialUrl: links.officialUrl, applyUrl: links.officialUrl } : {}),
          ...(links.notificationUrl ? { notificationUrl: links.notificationUrl } : {}),
          ...(dates.applicationStart ? { applicationStart: dates.applicationStart } : {}),
          ...(dates.applicationEnd ? { applicationEnd: dates.applicationEnd } : {}),
          ...(dates.examDate ? { examDate: dates.examDate } : {})
        };
        const unset = {};
        if (!links.officialUrl) { unset.officialUrl = 1; unset.applyUrl = 1; }
        if (!links.notificationUrl) unset.notificationUrl = 1;
        const insertDefaults = {
          title,
          organization: 'Government Exam',
          category: 'Government',
          status: 'draft',
          sourceType: 'automatic',
          sourceUrl: link || url,
          externalId
        };
        await ExamNotification.findOneAndUpdate(
          { externalId },
          {
            $setOnInsert: insertDefaults,
            $set: update,
            ...(Object.keys(unset).length ? { $unset: unset } : {})
          },
          { upsert: true }
        );
        imported += 1;
      }
    }
    res.json({ success: true, imported });
  } catch (e) { next(e); }
};
