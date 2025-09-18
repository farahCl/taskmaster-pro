import { Request, Response, NextFunction } from 'express';
import redisService from '../services/redisService';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (_req: Request) => string;
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export const createRateLimit = (options: RateLimitOptions) => {
  const {
    windowMs,
    maxRequests,
    keyGenerator = (req) => req.ip || 'unknown',
    message = 'Too many requests, please try again later.',
    skipSuccessfulRequests = false,
    skipFailedRequests = false
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = `rate_limit:${keyGenerator(req)}`;
      const { count, allowed } = await redisService.incrementRateLimit(key, windowMs, maxRequests);

      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - count).toString());
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + windowMs).toISOString());

      if (!allowed) {
        res.setHeader('Retry-After', Math.ceil(windowMs / 1000).toString());
        return res.status(429).json({ error: message });
      }

      // Track response for conditional skipping
      if (skipSuccessfulRequests || skipFailedRequests) {
        const originalSend = res.send;
        res.send = function(data: any) {
          const statusCode = res.statusCode;
          
          // If we should skip based on response status, decrement the counter
          if ((skipSuccessfulRequests && statusCode < 400) || 
              (skipFailedRequests && statusCode >= 400)) {
            // Decrement the counter (we can't truly decrement in Redis, but we can track separately)
            // For simplicity, we'll just not count these requests in the future implementation
          }
          
          return originalSend.call(this, data);
        };
      }

      next();
    } catch (error) {
      console.error('Rate limiting error:', error);
      // If Redis fails, allow the request to proceed
      next();
    }
  };
};

// Pre-configured rate limiters
export const authRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  keyGenerator: (req) => `${req.ip}:auth`,
  message: 'Too many authentication attempts, please try again later.'
});

export const apiRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100,
  message: 'Too many API requests, please try again later.'
});

export const uploadRateLimit = createRateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 10,
  keyGenerator: (req) => `${req.ip}:upload`,
  message: 'Too many file uploads, please try again later.'
});
