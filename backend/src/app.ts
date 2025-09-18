import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import session from 'express-session';
import RedisStore from 'connect-redis';
import csrf from 'csurf';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Import controllers
import authRoutes from './controllers/authController';
import taskRoutes from './controllers/taskController';
import teamRoutes from './controllers/teamController';
import attachmentRoutes from './controllers/attachmentController';
import adminRoutes from './controllers/adminController';
import notificationRoutes, { setNotificationService } from './controllers/notificationController';

// Import services
import { NotificationService } from './services/notificationService';
import { SocketHandler } from './websocket/socketHandler';
import redisService from './services/redisService';
import { createRateLimit } from './middleware/rateLimitCache';

// Import security middleware
import { 
  sanitizeInput,
  preventSQLInjection,
  securityLogger
} from './middleware/security';

dotenv.config();

const app = express();
const server = createServer(app);

// Initialize Redis
redisService.connect().catch(console.error);

// Create Redis Store for sessions
const sessionStore = new RedisStore({
  client: redisService.getClient(),
  prefix: 'sess:',
  ttl: 86400 // 24 hours
});

// Initialize Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? 'https://yourdomain.com' : 'http://localhost:3000',
    credentials: true
  }
});

// Initialize services
const notificationService = new NotificationService(io);
const socketHandler = new SocketHandler(io);

// Set notification service for controller
setNotificationService(notificationService);

// Enhanced security headers (using helmet with custom config)
app.use(helmet({
  contentSecurityPolicy: false, // Disable if causing issues with your frontend
  crossOriginEmbedderPolicy: false
}));

// Additional security headers
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  next();
});

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? 'https://yourdomain.com' : 'http://localhost:3000',
  credentials: true
}));

// Body parsing middleware (must come before session and CSRF)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Input sanitization and SQL injection prevention
app.use(sanitizeInput);
app.use(preventSQLInjection);

// Security logging
app.use(securityLogger);

// Session middleware (required for CSRF)
app.use(session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24, // 24 hours
    sameSite: 'lax'
  }
}));

// CSRF protection configuration
const csrfProtection = csrf({
  cookie: false // Use session instead of cookies
});

// CSRF token endpoint (needs to come before general CSRF protection)
app.get('/api/csrf-token', csrfProtection, (req: Request, res: Response) => {
  // Safely handle csrfToken which might be undefined
  const token = req.csrfToken ? req.csrfToken() : '';
  res.json({ csrfToken: token });
});

// Apply CSRF protection to all routes except auth and health
app.use((req: Request, res: Response, next: NextFunction) => {
  // Skip CSRF for specific paths
  const excludedPaths = [
    '/api/health',
    '/api/csrf-token',
    '/api/auth/login',
    '/api/auth/register'
  ];
  
  if (excludedPaths.some(path => req.path === path)) {
    return next();
  }
  
  // Skip CSRF for GET, HEAD, OPTIONS
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  
  // Apply CSRF for state-changing operations
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    csrfProtection(req, res, next);
  } else {
    next();
  }
});

// Redis-based rate limiting for auth routes
app.use('/api/auth', createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5, // 5 login attempts per 15 minutes
  keyGenerator: (req) => req.ip + ':auth',
  message: 'Too many authentication attempts, please try again later.'
}));

// General API rate limiting
app.use('/api', createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100, // 100 requests per 15 minutes
  keyGenerator: (req) => req.ip || req.connection.remoteAddress || 'unknown',
  message: 'Too many requests, please try again later.'
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/attachments', attachmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Enhanced health check endpoint
app.get('/api/health', async (req: Request, res: Response) => {
  const redisHealthy = await redisService.healthCheck();
  
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version,
    database: 'connected',
    redis: redisHealthy ? 'connected' : 'disconnected',
    connectedUsers: socketHandler.getConnectedUsers().length
  });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  // CSRF error handling
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({ 
      success: false,
      error: 'Invalid CSRF token. Please refresh and try again.' 
    });
  }
  
  console.error(err.stack);
  res.status(500).json({ 
    success: false,
    error: 'Something went wrong!' 
  });
});

// 404 handler - must be last!
app.use((req: Request, res: Response) => {
  res.status(404).json({ 
    success: false,
    error: 'Route not found' 
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔌 WebSocket server initialized`);
  console.log(`🗄️ Redis caching enabled`);
  console.log(`🔒 CSRF protection enabled`);
  console.log(`✅ Input validation active`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await redisService.disconnect();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await redisService.disconnect();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;