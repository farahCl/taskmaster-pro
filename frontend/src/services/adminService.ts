import api from './api';

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  newUsersThisMonth: number;
  adminUsers: number;
}

export interface SystemStats {
  totalTasks: number;
  completedTasks: number;
  totalTeams: number;
  totalAttachments: number;
}

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  _count: {
    createdTasks: number;
    assignedTasks: number;
    ownedTeams: number;
  };
}

export interface ActivityLog {
  type: string;
  description: string;
  timestamp: string;
  entityId: string;
}

class AdminService {
  async getStats(): Promise<{ users: UserStats; system: SystemStats }> {
    const response = await api.get('/admin/stats');
    return response.data.data;
  }

  async getUsers(page: number = 1, limit: number = 20): Promise<{
    users: AdminUser[];
    total: number;
    pages: number;
  }> {
    const response = await api.get(`/admin/users?page=${page}&limit=${limit}`);
    return response.data.data;
  }

  async updateUserRole(userId: string, role: string): Promise<void> {
    await api.put(`/admin/users/${userId}/role`, { role });
  }

  async toggleUserStatus(userId: string): Promise<void> {
    await api.put(`/admin/users/${userId}/toggle-status`);
  }

  async getActivityLogs(limit: number = 50): Promise<ActivityLog[]> {
    const response = await api.get(`/admin/activity?limit=${limit}`);
    return response.data.data;
  }
}

const adminService = new AdminService();
export default adminService;