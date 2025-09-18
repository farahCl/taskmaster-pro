import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';

export interface AuthRequest extends Request {
user?: JwtPayload;
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access token required' });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    req.user = decoded;
    next();
} catch (_error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
}
};

export const requireRole = (roles: string[]) => {
return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
};
};
