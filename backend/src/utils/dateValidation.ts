export const validateDueDate = (dueDate: string): { isValid: boolean; message?: string } => {
  const date = new Date(dueDate);
  const now = new Date();
  
  // Set time to start of day for comparison
  const dueDateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const nowOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  if (isNaN(date.getTime())) {
    return { isValid: false, message: 'Invalid date format' };
  }
  
  if (dueDateOnly < nowOnly) {
    return { isValid: false, message: 'Due date cannot be in the past' };
  }
  
  return { isValid: true };
};

export const isTaskOverdue = (dueDate: string | null, status: string): boolean => {
  if (!dueDate || status === 'DONE' || status === 'CANCELLED') {
    return false;
  }
  
  const due = new Date(dueDate);
  const now = new Date();
  
  return due < now;
};

export const getDaysUntilDue = (dueDate: string): number => {
  const due = new Date(dueDate);
  const now = new Date();
  const diffTime = due.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const formatDueDate = (dueDate: string): string => {
  const date = new Date(dueDate);
  const now = new Date();
  const diffDays = getDaysUntilDue(dueDate);
  
  if (diffDays === 0) {
    return 'Due today';
  } else if (diffDays === 1) {
    return 'Due tomorrow';
  } else if (diffDays === -1) {
    return '1 day overdue';
  } else if (diffDays < 0) {
    return `${Math.abs(diffDays)} days overdue`;
  } else if (diffDays <= 7) {
    return `Due in ${diffDays} days`;
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  }
};
