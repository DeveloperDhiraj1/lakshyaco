const EXAM_CATEGORIES = [
  { slug: 'government-engineering', label: 'Government Engineering Exams' },
  { slug: 'government-medical',     label: 'Government Medical Exams' },
  { slug: 'government-recruitment', label: 'Government Recruitment Exams' },
  { slug: 'defence',                label: 'Defence Exams' },
  { slug: 'banking-finance',        label: 'Banking & Finance Exams' },
  { slug: 'railway',                label: 'Railway Exams' },
  { slug: 'state-government',       label: 'State Government Exams' },
  { slug: 'board',                  label: 'Board Exams' },
  { slug: 'college-entrance',       label: 'College Entrance Exams' },
  { slug: 'placement-prep',         label: 'Placement Preparation' },
  { slug: 'gate-prep',              label: 'GATE Preparation' },
  { slug: 'skill-development',      label: 'Skill Development' },
  { slug: 'computer-it',            label: 'Computer & IT Certifications' },
  { slug: 'management',             label: 'Management Exams' },
  { slug: 'law',                    label: 'Law Exams' },
  { slug: 'other-competitive',      label: 'Other Competitive Exams' }
];

const LIBRARY_TYPES = [
  { slug: 'study_material',       label: 'Study Material' },
  { slug: 'previous_year_papers', label: 'Previous Year Papers' },
  { slug: 'notes',                label: 'Notes' },
  { slug: 'ebooks',                label: 'E-Books' },
  { slug: 'question_banks',       label: 'Question Banks' }
];

const EXAM_CATEGORY_SLUGS = EXAM_CATEGORIES.map((c) => c.slug);
const LIBRARY_TYPE_SLUGS = LIBRARY_TYPES.map((t) => t.slug);

module.exports = {
  EXAM_CATEGORIES,
  LIBRARY_TYPES,
  EXAM_CATEGORY_SLUGS,
  LIBRARY_TYPE_SLUGS
};
