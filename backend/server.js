const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const dns = require('node:dns');
const dotenv = require('dotenv');

// Load environment variables based on NODE_ENV

const nodeEnv = process.env.NODE_ENV || 'development';
if (nodeEnv === 'production') {
  dotenv.config({ path: path.join(__dirname, '.env.production') });
} else {
  dotenv.config({ path: path.join(__dirname, '.env.development') });
}

const dnsServers = (process.env.MONGODB_DNS_SERVERS || '')
  .split(',')
  .map((server) => server.trim())
  .filter(Boolean);

if (dnsServers.length > 0) {
  dns.setServers(dnsServers);
}

const logger = require('./src/utils/logger');
const connectDB = require('./src/configs/db');
const { apiLimiter } = require('./src/middlewares/rateLimiter');
const { errorHandler } = require('./src/middlewares/error.middleware');
const { initQueues } = require('./src/jobs/queue');
const { initSocket } = require('./src/socket/socketHandler');
const { syncFeeds, sendDueReminders } = require('./src/controllers/examNotification.controller');

// Swagger Documentation Modules
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./src/docs/swagger');

// Initialize Express App
const app = express();
const server = http.createServer(app);

// Render/Vercel route traffic through a proxy, so trust the first hop
// so req.ip and express-rate-limit see the real client address.
app.set('trust proxy', 1);

// FRONTEND_URL is a comma-separated list of allowed origins. Entries may be
// exact (https://app.example.com) or contain `*` wildcards
// (https://*.vercel.app) so Vercel preview deploys don't need re-listing.
const allowedOriginEntries = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const originMatchers = allowedOriginEntries.map((entry) => {
  if (!entry.includes('*')) return (origin) => origin === entry;
  const pattern = new RegExp(
    '^' + entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'
  );
  return (origin) => pattern.test(origin);
});

const corsOriginMatcher = (origin, callback) => {
  // No origin = same-origin or non-browser caller (curl, server-to-server) — allow.
  if (!origin) return callback(null, true);
  if (originMatchers.some((match) => match(origin))) return callback(null, true);
  return callback(new Error(`CORS: origin ${origin} not in allow-list`));
};

// Initialize Socket.io
const io = socketIo(server, {
  cors: {
    origin: corsOriginMatcher,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Attach Socket.io handlers
initSocket(io);

// Initialize Background Job Queues
initQueues();

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false // Allow loading local uploads on frontend image elements
}));

app.use(cors({
  origin: corsOriginMatcher,
  credentials: true
}));

// Rate Limiting
app.use('/api/', apiLimiter);

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Custom Cookie Parser Middleware (removes external cookie-parser library dependency)
app.use((req, res, next) => {
  req.cookies = {};
  if (req.headers.cookie) {
    const rawCookies = req.headers.cookie.split(';');
    for (const cookie of rawCookies) {
      const parts = cookie.split('=');
      if (parts.length >= 2) {
        req.cookies[parts[0].trim()] = parts.slice(1).join('=').trim();
      }
    }
  }
  next();
});

// Serve Local Uploads Folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Swagger Documentation API Explorer
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Route Handlers
app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/questions', require('./src/routes/question.routes'));
app.use('/api/tests', require('./src/routes/test.routes'));
app.use('/api/code-lab', require('./src/routes/codeLab.routes'));
app.use('/api/ai', require('./src/routes/ai.routes'));
app.use('/api/payments', require('./src/routes/payment.routes'));
app.use('/api/admin', require('./src/routes/admin.routes'));
app.use('/api/scholarships', require('./src/routes/scholarship.routes'));
app.use('/api/scholarship-exams', require('./src/routes/scholarshipExam.routes'));
app.use('/api/certificates', require('./src/routes/scholarshipCertificate.routes'));
app.use('/api/admin/scholarships', require('./src/routes/scholarshipAdmin.routes'));
app.use('/api/blogs', require('./src/routes/blog.routes'));
app.use('/api/events', require('./src/routes/event.routes'));
app.use('/api/exam-notifications', require('./src/routes/examNotification.routes'));
app.use('/api/notifications', require('./src/routes/notification.routes'));
app.use('/api/courses', require('./src/routes/course.routes'));
app.use('/api/lessons', require('./src/routes/lesson.routes'));
app.use('/api/live-classes', require('./src/routes/liveClass.routes'));
app.use('/api/notes', require('./src/routes/note.routes'));
app.use('/api/comments', require('./src/routes/comment.routes'));
app.use('/api/support', require('./src/routes/support.routes'));
app.use('/api/library', require('./src/routes/library.routes'));
app.use('/api/teacher', require('./src/routes/teacher.routes'));
app.use('/api/announcements', require('./src/routes/announcement.routes'));
app.use('/api/site', require('./src/routes/site.routes'));
app.use('/api/reviews', require('./src/routes/review.routes'));
app.use('/api/admin/reviews', require('./src/routes/adminReview.routes'));

// Simple Healthcheck Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', env: process.env.NODE_ENV });
});

// Route Fallback
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'API Route Not Found' });
});

// Global Error Handler Middleware 
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT;

const startServer = async () => {
  await connectDB();

  await new Promise((resolve, reject) => {
    const handleListenError = (error) => {
      server.off('error', handleListenError);
      reject(error);
    };
    const handleListening = () => {
      server.off('error', handleListenError);
      logger.info(`Server started in ${nodeEnv} mode on port ${PORT}`);
      logger.info(`API Documentation available at http://localhost:${PORT}/api-docs`);
      resolve(server);
    };
    server.once('error', handleListenError);
    server.listen(PORT, handleListening);
  });

  // Keep configured government RSS/Atom feeds fresh. Imported notices remain
  // drafts, so an admin still reviews them before students see them.
  setTimeout(() => syncFeeds({}, { status: () => ({ json: () => {} }), json: () => {} }, (error) => logger.error(`Exam notification sync failed: ${error.message}`)), 60_000);
  setInterval(() => syncFeeds({}, { status: () => ({ json: () => {} }), json: () => {} }, (error) => logger.error(`Exam notification sync failed: ${error.message}`)), 30 * 60_000);
  setTimeout(() => sendDueReminders().catch((error) => logger.error(`Exam reminder run failed: ${error.message}`)), 90_000);
  setInterval(() => sendDueReminders().catch((error) => logger.error(`Exam reminder run failed: ${error.message}`)), 15 * 60_000);

  return server;
};

if (require.main === module) {
  startServer().catch((error) => {
    logger.error(`Server startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { app, server, startServer };
