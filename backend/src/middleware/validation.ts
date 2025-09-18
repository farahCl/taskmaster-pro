import { Request, Response, NextFunction } from 'express';
import {
  validateTaskData,
  validatePartialTaskData,
  validateTeamData,
  validateRegistrationData,
  validateQueryParams,
  isValidId
} from '../utils/validation';

// Middleware for validating task creation
export const validateCreateTask = (req: Request, res: Response, next: NextFunction) => {
  const validation = validateTaskData(req.body);
  
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      errors: validation.errors
    });
  }
  
  next();
};

// Middleware for validating task updates
export const validateUpdateTask = (req: Request, res: Response, next: NextFunction) => {
  const validation = validatePartialTaskData(req.body);
  
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      errors: validation.errors
    });
  }
  
  next();
};

// Middleware for validating team creation
export const validateCreateTeam = (req: Request, res: Response, next: NextFunction) => {
  const validation = validateTeamData(req.body);
  
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      errors: validation.errors
    });
  }
  
  next();
};

// Middleware for validating user registration
export const validateRegistration = (req: Request, res: Response, next: NextFunction) => {
  const validation = validateRegistrationData(req.body);
  
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      errors: validation.errors
    });
  }
  
  next();
};

// Middleware for validating ID parameters
export const validateIdParam = (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  
  if (!id || !isValidId(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid ID format'
    });
  }
  
  next();
};

// Middleware for validating query parameters
export const validateQuery = (req: Request, res: Response, next: NextFunction) => {
  const validation = validateQueryParams(req.query);
  
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      errors: validation.errors
    });
  }
  
  next();
};

// Generic validation middleware factory
export const createValidationMiddleware = (validationFn: (_data: any) => { isValid: boolean; errors: string[] }) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const validation = validationFn(req.body);
    
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        errors: validation.errors
      });
    }
    
    next();
  };
};
