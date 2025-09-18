export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  assigneeId?: string;
  teamId?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  assigneeId?: string;
  teamId?: string;
}

export interface TaskResponse {
  id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  dueDate?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  creator: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  team?: {
    id: string;
    name: string;
  };
}

export interface TaskStats {
  total: number;
  byStatus: {
    TODO: number;
    IN_PROGRESS: number;
    DONE: number;
  };
  overdue: number;
  dueToday: number;
  dueThisWeek: number;
  completedThisWeek: number;
  completedThisMonth: number;
  productivityMetrics: {
    averageCompletionTime: number;
    tasksPerWeek: number;
    completionRate: number;
  };
}

export interface ProductivityMetrics {
  period: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string;
  tasksCompleted: number;
  tasksCreated: number;
  averageCompletionTime: number;
  completedPerDay: number;
  createdPerDay: number;
}
