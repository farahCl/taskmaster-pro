import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

export interface UserManagementResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  _count: {
    createdTasks: number;
    assignedTasks: number;
    ownedTeams: number;
  };
}

export class AdminService {
  async getUserStats(): Promise<UserStats> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalUsers, activeUsers, newUsersThisMonth, adminUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: startOfMonth
          }
        }
      }),
      prisma.user.count({ where: { role: 'ADMIN' } })
    ]);

    return {
      totalUsers,
      activeUsers,
      newUsersThisMonth,
      adminUsers
    };
  }

  async getSystemStats(): Promise<SystemStats> {
    const [totalTasks, completedTasks, totalTeams, totalAttachments] = await Promise.all([
      prisma.task.count(),
      prisma.task.count({ where: { status: 'DONE' } }),
      prisma.team.count({ where: { isActive: true } }),
      prisma.attachment.count()
    ]);

    return {
      totalTasks,
      completedTasks,
      totalTeams,
      totalAttachments
    };
  }

  async getAllUsers(page: number = 1, limit: number = 20): Promise<{
    users: UserManagementResponse[];
    total: number;
    pages: number;
  }> {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              createdTasks: true,
              assignedTasks: true,
              ownedTeams: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.user.count()
    ]);

    return {
      users: users.map(user => ({
        ...user,
        createdAt: user.createdAt.toISOString()
      })),
      total,
      pages: Math.ceil(total / limit)
    };
  }

  async updateUserRole(userId: string, role: 'ADMIN' | 'MANAGER' | 'MEMBER', adminId: string): Promise<void> {
    // Verify admin permissions
    const admin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      throw new Error('Insufficient permissions');
    }

    // Cannot change your own role
    if (userId === adminId) {
      throw new Error('Cannot modify your own role');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role }
    });
  }

  async toggleUserStatus(userId: string, adminId: string): Promise<void> {
    const admin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      throw new Error('Insufficient permissions');
    }

    if (userId === adminId) {
      throw new Error('Cannot modify your own status');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true }
    });

    if (!user) {
      throw new Error('User not found');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive }
    });
  }

  async getActivityLogs(limit: number = 50): Promise<any[]> {
    // Get recent tasks, teams, and user activities
    const [recentTasks, recentTeams, recentUsers] = await Promise.all([
      prisma.task.findMany({
        take: limit / 3,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          createdAt: true,
          creator: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      }),
      prisma.team.findMany({
        take: limit / 3,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          createdAt: true,
          owner: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      }),
      prisma.user.findMany({
        take: limit / 3,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          createdAt: true
        }
      })
    ]);

    const activities = [
      ...recentTasks.map(task => ({
        type: 'task_created',
        description: `${task.creator.firstName} ${task.creator.lastName} created task "${task.title}"`,
        timestamp: task.createdAt.toISOString(),
        entityId: task.id
      })),
      ...recentTeams.map(team => ({
        type: 'team_created',
        description: `${team.owner.firstName} ${team.owner.lastName} created team "${team.name}"`,
        timestamp: team.createdAt.toISOString(),
        entityId: team.id
      })),
      ...recentUsers.map(user => ({
        type: 'user_registered',
        description: `New user registered: ${user.firstName} ${user.lastName}`,
        timestamp: user.createdAt.toISOString(),
        entityId: user.id
      }))
    ];

    return activities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }
}
