const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { PrismaClient } = require('@prisma/client');

const { logger } = require('./config/logger');
const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');

// ============================
// IMPORT ALL ROUTE MODULES
// ============================
const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const journalRoutes = require('./modules/journals/journal.routes');
const pageRoutes = require('./modules/pages/page.routes');
const reminderRoutes = require('./modules/reminders/reminder.routes');
const indexRoutes = require('./modules/index/index.routes');

const app = express();
const prisma = new PrismaClient();

// ============================
// MIDDLEWARE (Order matters!)
// ============================

// 1. Security headers
app.use(helmet());

// 2. CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || '*',
  credentials: true
}));

// 3. Compression
app.use(compression());

// 4. JSON parsing (limit 10MB for images)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 5. Logging
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
app.use(requestLogger);

// 6. Rate limiting (global, applies to all /api routes)
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) * 60 * 1000 || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api', limiter);

// ============================
// PUBLIC ROUTES
// ============================

// Root route – API info
app.get('/', (req, res) => {
  res.json({
    name: 'Journal App API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      users: '/api/users',
      journals: '/api/journals',
      pages: '/api/pages',
      reminders: '/api/reminders',
      index: '/api/index'
    }
  });
});

// Health check – also tests database
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage()
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// ============================
// API ROUTES (Protected by individual route middleware)
// ============================

app.use('/api/auth', authRoutes);          // Public: register, login, refresh
app.use('/api/users', userRoutes);         // Protected: requires authentication
app.use('/api/journals', journalRoutes);   // Protected: requires authentication
app.use('/api/pages', pageRoutes);         // Protected: requires authentication
app.use('/api/reminders', reminderRoutes); // Protected: requires authentication
app.use('/api/index', indexRoutes);        // Protected: requires authentication

// ============================
// 404 HANDLER
// ============================

app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// ============================
// GLOBAL ERROR HANDLER
// ============================

app.use(errorHandler);

// ============================
// START SERVER
// ============================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`📡 Environment: ${process.env.NODE_ENV}`);
  logger.info(`📊 Database: ${process.env.DATABASE_URL?.split('@')[1]?.split('/')[0] || 'local'}`);
});

// ============================
// GRACEFUL SHUTDOWN
// ============================

process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT signal received: closing HTTP server');
  await prisma.$disconnect();
  process.exit(0);
});

module.exports = app;