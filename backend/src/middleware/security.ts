import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import validator from 'validator';
import crypto from 'crypto';
import csrf from 'csurf';

// CSRF Protection with personalized tokens (as per dossier page 20)
export const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    key: '_csrf',
    path: '/'
  }
});

// Generate personalized CSRF token
export const generatePersonalizedCSRFToken = (userId: string): string => {
  const timestamp = Date.now().toString();
  const hash = crypto.createHash('sha256')
    .update(userId + timestamp + process.env.JWT_SECRET)
    .digest('hex');
  return hash;
};

// Enhanced security headers configuration (as per dossier page 33-34)
export const enhancedSecurityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // HSTS (HTTP Strict Transport Security)
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  
  // CSP (Content Security Policy)
  res.setHeader('Content-Security-Policy', 
    'default-src \'self\'; ' +
    'script-src \'self\' \'unsafe-inline\' \'unsafe-eval\'; ' +
    'style-src \'self\' \'unsafe-inline\'; ' +
    'img-src \'self\' data: https:; ' +
    'font-src \'self\' data:; ' +
    'connect-src \'self\' ws: wss:;'
  );
  
  // Additional security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  next();
};

// Input validation with Validator.js (as per dossier page 12, 46)
export const validateEmail = (email: string): boolean => {
  return validator.isEmail(email);
};

export const validatePassword = (password: string): { isValid: boolean; message?: string } => {
  if (!password || password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long' };
  }
  
  if (!validator.isStrongPassword(password, {
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 0
  })) {
    return { 
      isValid: false, 
      message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number' 
    };
  }
  
  return { isValid: true };
};

// Validation middleware for registration (matching dossier page 46)
export const validateRegistration = (req: Request, res: Response, next: NextFunction) => {
  const { email, password, firstName, lastName } = req.body;
  
  // Email validation
  if (!email || !validateEmail(email)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid email format'
    });
  }
  
  // Password validation
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.isValid) {
    return res.status(400).json({
      success: false,
      error: passwordValidation.message
    });
  }
  
  // Name validation
  if (!firstName || !validator.isAlpha(firstName.replace(/\s/g, ''))) {
    return res.status(400).json({
      success: false,
      error: 'First name must contain only letters'
    });
  }
  
  if (!lastName || !validator.isAlpha(lastName.replace(/\s/g, ''))) {
    return res.status(400).json({
      success: false,
      error: 'Last name must contain only letters'
    });
  }
  
  next();
};

// Task validation middleware (as per dossier page 11)
export const validateTask = (req: Request, res: Response, next: NextFunction) => {
  const { title, description, dueDate, priority } = req.body;
  
  // Title validation (obligatoire, non vide après trim)
  if (!title || validator.isEmpty(title.trim())) {
    return res.status(400).json({
      success: false,
      error: 'Task title is required and cannot be empty'
    });
  }
  
  // Description validation
  if (description && !validator.isLength(description, { max: 1000 })) {
    return res.status(400).json({
      success: false,
      error: 'Description must not exceed 1000 characters'
    });
  }
  
  // Due date validation (ne peut être antérieure à la date du jour)
  if (dueDate) {
    const dueDateObj = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (dueDateObj < today) {
      return res.status(400).json({
        success: false,
        error: 'Due date cannot be in the past'
      });
    }
  }
  
  // Priority validation (LOW, MEDIUM, HIGH, URGENT)
  const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  if (priority && !validPriorities.includes(priority)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid priority. Must be LOW, MEDIUM, HIGH, or URGENT'
    });
  }
  
  next();
};

// Team validation middleware (as per dossier page 11-12)
export const validateTeam = (req: Request, res: Response, next: NextFunction) => {
  const { name, description } = req.body;
  
  // Name validation (obligatoire, unique par propriétaire)
  if (!name || validator.isEmpty(name.trim())) {
    return res.status(400).json({
      success: false,
      error: 'Team name is required'
    });
  }
  
  if (!validator.isLength(name, { min: 3, max: 50 })) {
    return res.status(400).json({
      success: false,
      error: 'Team name must be between 3 and 50 characters'
    });
  }
  
  // Description validation
  if (description && !validator.isLength(description, { max: 500 })) {
    return res.status(400).json({
      success: false,
      error: 'Description must not exceed 500 characters'
    });
  }
  
  next();
};

// Enhanced rate limiting for different endpoints (already in place)
export const strictRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false
});

export const normalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    error: 'Rate limit exceeded, please try again later.'
  }
});

// Input sanitization middleware (enhanced with Validator.js)
export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  const sanitizeObject = (obj: any): any => {
    if (typeof obj === 'string') {
      // Use validator.js escape method for better sanitization
      return validator.escape(validator.trim(obj));
    }
    if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    }
    if (obj && typeof obj === 'object' && obj.constructor === Object) {
      const sanitized: any = {};
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          sanitized[key] = sanitizeObject(obj[key]);
        }
      }
      return sanitized;
    }
    return obj;
  };

  if (req.body && Object.keys(req.body).length > 0) {
    try {
      req.body = sanitizeObject(req.body);
    } catch (error) {
      console.warn('Input sanitization failed:', error);
    }
  }

  next();
};

// SQL injection prevention (additional layer with Validator.js)
export const preventSQLInjection = (req: Request, res: Response, next: NextFunction) => {
  const checkForSQL = (value: string): boolean => {
    // Use validator.js to check for potential SQL injection
    return validator.contains(value.toUpperCase(), 'SELECT') ||
           validator.contains(value.toUpperCase(), 'INSERT') ||
           validator.contains(value.toUpperCase(), 'UPDATE') ||
           validator.contains(value.toUpperCase(), 'DELETE') ||
           validator.contains(value.toUpperCase(), 'DROP') ||
           validator.contains(value, '--') ||
           validator.contains(value, '/*') ||
           validator.contains(value, '*/');
  };

  const validateInput = (obj: any): boolean => {
    if (typeof obj === 'string') {
      return checkForSQL(obj);
    }
    if (Array.isArray(obj)) {
      return obj.some(validateInput);
    }
    if (obj && typeof obj === 'object') {
      return Object.values(obj).some(validateInput);
    }
    return false;
  };

  if (req.body && validateInput(req.body)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid input detected'
    });
  }

  next();
};

// Request logging for security monitoring
export const securityLogger = (req: Request, res: Response, next: NextFunction) => {
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    userId: (req as any).user?.userId || 'anonymous'
  };

  // In production, send to proper logging service
  if (process.env.NODE_ENV === 'development') {
    console.log('Security Log:', JSON.stringify(logData));
  }
  
  next();
};
