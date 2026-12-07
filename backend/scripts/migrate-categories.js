// One-time migration: normalise legacy exam/library category strings
// onto the new EXAM_CATEGORY_SLUGS and LIBRARY_TYPE_SLUGS enums.
//
// Usage: node backend/scripts/migrate-categories.js
// Set NODE_ENV=production for prod DB.

const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

const nodeEnv = process.env.NODE_ENV || 'development';
const envFile = nodeEnv === 'production' ? '.env.production' : '.env.development';
dotenv.config({ path: path.join(__dirname, '..', envFile) });

const Test = require('../src/models/Test');
const LibraryResource = require('../src/models/LibraryResource');
const { EXAM_CATEGORY_SLUGS, LIBRARY_TYPE_SLUGS } = require('../src/constants/categories');

const TEST_MAP = {
  BTSC: 'government-engineering',
  SSC: 'government-recruitment',
  Railway: 'railway',
  BPSC: 'state-government',
  Polytechnic: 'college-entrance'
};

const LIB_MAP = {
  formula_sheets: 'study_material',
  current_affairs: 'study_material',
  handwritten_notes: 'notes',
  programming_notes: 'study_material'
};

const TEST_FALLBACK = 'other-competitive';
const LIB_FALLBACK = 'study_material';

const main = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.error('Missing MONGODB_URI / MONGO_URI in env');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log(`Connected to ${nodeEnv} DB`);

  // Tests
  const tests = await Test.find({}, { _id: 1, examCategory: 1 }).lean();
  let testUpdated = 0;
  for (const t of tests) {
    const cur = t.examCategory;
    if (EXAM_CATEGORY_SLUGS.includes(cur)) continue;
    const next = TEST_MAP[cur] || TEST_FALLBACK;
    await Test.updateOne({ _id: t._id }, { $set: { examCategory: next } });
    testUpdated += 1;
  }
  console.log(`Tests: scanned ${tests.length}, updated ${testUpdated}`);

  // Library resources
  const resources = await LibraryResource.find({}, { _id: 1, category: 1 }).lean();
  let libUpdated = 0;
  for (const r of resources) {
    const cur = r.category;
    if (LIBRARY_TYPE_SLUGS.includes(cur)) continue;
    const next = LIB_MAP[cur] || LIB_FALLBACK;
    await LibraryResource.updateOne({ _id: r._id }, { $set: { category: next } });
    libUpdated += 1;
  }
  console.log(`LibraryResources: scanned ${resources.length}, updated ${libUpdated}`);

  await mongoose.disconnect();
  console.log('Done.');
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
