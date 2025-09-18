import validator from 'validator';

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): { isValid: boolean; message?: string } => {
  if (password.length < 8) {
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

export const validateTaskData = (data: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!data.title || validator.isEmpty(data.title.trim())) {
    errors.push('Task title is required');
  }
  
  // Description validation
  if (data.description && data.description.length > 1000) {
    errors.push('Description must not exceed 1000 characters');
  }
  
  // Priority validation (LOW, MEDIUM, HIGH, URGENT)
  const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  if (data.priority && !validPriorities.includes(data.priority)) {
    errors.push('Invalid priority level');
  }
  
  // Due date validation
  if (data.dueDate) {
    const dueDate = new Date(data.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (dueDate < today) {
      errors.push('Due date cannot be in the past');
    }
  }
  
  // Status validation
  const validStatuses = ['TODO', 'IN_PROGRESS', 'DONE'];
  if (data.status && !validStatuses.includes(data.status)) {
    errors.push('Invalid status');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Team validation
export const validateTeamData = (data: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Team name validation
  if (!data.name || validator.isEmpty(data.name.trim())) {
    errors.push('Team name is required');
  }
  
  if (data.name && data.name.length > 100) {
    errors.push('Team name must not exceed 100 characters');
  }
  
  // Description validation
  if (data.description && data.description.length > 500) {
    errors.push('Description must not exceed 500 characters');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// User registration validation
export const validateRegistrationData = (data: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // First name validation
  if (!data.firstName || validator.isEmpty(data.firstName.trim())) {
    errors.push('First name is required');
  }
  
  if (data.firstName && !validator.isAlpha(data.firstName.replace(/\s/g, ''))) {
    errors.push('First name must contain only letters');
  }
  
  // Last name validation
  if (!data.lastName || validator.isEmpty(data.lastName.trim())) {
    errors.push('Last name is required');
  }
  
  if (data.lastName && !validator.isAlpha(data.lastName.replace(/\s/g, ''))) {
    errors.push('Last name must contain only letters');
  }
  
  // Email validation
  if (!data.email || !validator.isEmail(data.email)) {
    errors.push('Valid email is required');
  }
  
  // Password validation
  if (!data.password) {
    errors.push('Password is required');
  } else {
    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.isValid) {
      errors.push(passwordValidation.message!);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Validate update operations (partial validation)
export const validatePartialTaskData = (data: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Only validate fields that are present
  if (data.title !== undefined) {
    if (validator.isEmpty(data.title.trim())) {
      errors.push('Task title cannot be empty');
    }
  }
  
  if (data.description !== undefined && data.description.length > 1000) {
    errors.push('Description must not exceed 1000 characters');
  }
  
  if (data.priority !== undefined) {
    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
    if (!validPriorities.includes(data.priority)) {
      errors.push('Invalid priority level');
    }
  }
  
  if (data.dueDate !== undefined && data.dueDate !== null) {
    const dueDate = new Date(data.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (dueDate < today) {
      errors.push('Due date cannot be in the past');
    }
  }
  
  if (data.status !== undefined) {
    const validStatuses = ['TODO', 'IN_PROGRESS', 'DONE'];
    if (!validStatuses.includes(data.status)) {
      errors.push('Invalid status');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Sanitize output to prevent XSS
export const sanitizeOutput = (data: any): any => {
  if (typeof data === 'string') {
    return validator.escape(data);
  }
  
  if (Array.isArray(data)) {
    return data.map(sanitizeOutput);
  }
  
  if (data && typeof data === 'object') {
    const sanitized: any = {};
    for (const key in data) {
      // Don't sanitize certain fields like IDs, dates, booleans
      if (['id', 'createdAt', 'updatedAt', 'dueDate', 'isActive'].includes(key) || 
          typeof data[key] === 'boolean' || 
          typeof data[key] === 'number' ||
          data[key] instanceof Date) {
        sanitized[key] = data[key];
      } else {
        sanitized[key] = sanitizeOutput(data[key]);
      }
    }
    return sanitized;
  }
  
  return data;
};

// Validate MongoDB ObjectId format (if needed for any IDs)
export const isValidId = (id: string): boolean => {
  // For Prisma with auto-increment IDs
  if (!isNaN(Number(id)) && Number(id) > 0) {
    return true;
  }
  
  // For UUID format if using UUIDs
  return validator.isUUID(id);
};

// Validate query parameters
export const validateQueryParams = (params: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Validate pagination
  if (params.page !== undefined) {
    const page = Number(params.page);
    if (isNaN(page) || page < 1) {
      errors.push('Page must be a positive number');
    }
  }
  
  if (params.limit !== undefined) {
    const limit = Number(params.limit);
    if (isNaN(limit) || limit < 1 || limit > 100) {
      errors.push('Limit must be between 1 and 100');
    }
  }
  
  // Validate sort parameters
  if (params.sortBy !== undefined) {
    const validSortFields = ['createdAt', 'updatedAt', 'dueDate', 'priority', 'status', 'title'];
    if (!validSortFields.includes(params.sortBy)) {
      errors.push('Invalid sort field');
    }
  }
  
  if (params.sortOrder !== undefined) {
    if (!['asc', 'desc'].includes(params.sortOrder.toLowerCase())) {
      errors.push('Sort order must be "asc" or "desc"');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};
