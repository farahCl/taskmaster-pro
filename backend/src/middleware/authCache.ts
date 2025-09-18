import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { JwtPayload } from '../types/auth';
import redisService from '../services/redisService';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export const authenticateWithCache = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const token = authHeader.substring(7);
    
    // Check if token is blacklisted
    const isBlacklisted = await redisService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      return res.status(401).json({ error: 'Token has been revoked' });
    }

    const decoded = verifyToken(token);
    
    // Check if user session exists in cache
    const cachedSession = await redisService.getUserSession(decoded.userId);
    if (cachedSession) {
      req.user = decoded;
      return next();
    }

    // If no cached session, verify token and create session
    req.user = decoded;
    
    // Store session in Redis
    await redisService.storeUserSession(decoded.userId, {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      lastActivity: new Date()
    });

    next();
  } catch (_error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
