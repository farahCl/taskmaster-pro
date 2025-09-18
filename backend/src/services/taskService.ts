import { PrismaClient } from '@prisma/client';
import { CreateTaskRequest, UpdateTaskRequest, TaskResponse, TaskStats, ProductivityMetrics } from '../types/task';
// import { NotificationService } from './notificationService';
import { validateDueDate } from '../utils/dateValidation';

const prisma = new PrismaClient();

interface TaskQuery {
  page?: string | number;
  limit?: string | number;
  sortBy?: string;
  sortOrder?: string;
  status?: string;
  priority?: string;
}

export class TaskService {
  async createTask(data: CreateTaskRequest, creatorId: string): Promise<TaskResponse> {
    const { title, description, priority, dueDate, assigneeId, teamId } = data;

    // Validate required fields (as per dossier page 11)
    if (!title?.trim()) {
      throw new Error('Task title is required');
    }

    // Validate due date if provided (cannot be in the past - dossier page 11)
    if (dueDate) {
      const validation = validateDueDate(dueDate);
      if (!validation.isValid) {
        throw new Error(validation.message);
      }
    }

    // Validate assignee exists if provided
    if (assigneeId) {
      const assignee = await prisma.user.findUnique({
        where: { id: assigneeId }
      });
      if (!assignee) {
        throw new Error('Assignee not found');
      }
    }

    // Validate team exists if provided
    if (teamId) {
      const team = await prisma.team.findUnique({
        where: { id: teamId }
      });
      if (!team) {
        throw new Error('Team not found');
      }
    }

    // Create task data with automatic creator assignment (dossier page 11)
    const taskData: any = {
      title: title.trim(),
      description: description?.trim(),
      priority: priority || 'MEDIUM', // Default priority as per dossier
      status: 'TODO', // Initial status
      dueDate: dueDate ? new Date(dueDate) : null,
      creator: {
        connect: {
          id: creatorId
        }
      }
    };

    // Add assignee if provided
    if (assigneeId) {
      taskData.assignee = {
        connect: {
          id: assigneeId
        }
      };
    }

    // Add team if provided
    if (teamId) {
      taskData.team = {
        connect: {
          id: teamId
        }
      };
    }

    const task = await prisma.task.create({
      data: taskData,
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        team: {
          select: {
            id: true,
            name: true
          }
        },
        attachments: {
          include: {
            uploader: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    return this.formatTaskResponse(task);
  }

  async updateTask(taskId: string, data: UpdateTaskRequest, userId: string): Promise<TaskResponse> {
    // Validate due date if provided (cannot be in the past - dossier page 11)
    if (data.dueDate) {
      const validation = validateDueDate(data.dueDate);
      if (!validation.isValid) {
        throw new Error(validation.message);
      }
    }

    // Check if task exists and user has permission
    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        creator: true,
        assignee: true,
        team: {
          include: {
            members: true
          }
        }
      }
    });

    if (!existingTask) {
      throw new Error('Task not found');
    }

    // Check permissions - creator, assignee, or team member can update (dossier page 11)
    const canUpdate = await this.canUserModifyTask(taskId, userId);
    if (!canUpdate) {
      throw new Error('Insufficient permissions to update this task');
    }

    // Validate assignee if provided
    if (data.assigneeId) {
      const assignee = await prisma.user.findUnique({
        where: { id: data.assigneeId }
      });
      if (!assignee) {
        throw new Error('Assignee not found');
      }
    }

    // Prepare update data with business rules
    const updateData: any = {};

    if (data.title) updateData.title = data.title.trim();
    if (data.description !== undefined) updateData.description = data.description?.trim();
    if (data.status) updateData.status = data.status;
    if (data.priority) updateData.priority = data.priority;
    if (data.dueDate) updateData.dueDate = new Date(data.dueDate);
    
    // Auto-set completion timestamp when status changes to DONE (dossier page 11)
    if (data.status === 'DONE' && existingTask.status !== 'DONE') {
      updateData.completedAt = new Date();
    }
    
    // Clear completion timestamp if status changes from DONE to something else
    if (data.status && data.status !== 'DONE' && existingTask.status === 'DONE') {
      updateData.completedAt = null;
    }

    // Handle assignee relationship
    if (data.assigneeId) {
      updateData.assignee = {
        connect: {
          id: data.assigneeId
        }
      };
    }

    // Update task
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        team: {
          select: {
            id: true,
            name: true
          }
        },
        attachments: {
          include: {
            uploader: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    return this.formatTaskResponse(updatedTask);
  }

  async deleteTask(taskId: string, userId: string): Promise<void> {
    // Check if task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      throw new Error('Task not found');
    }

    // Check permissions - only creator or team leader can delete (dossier page 11)
    const canDelete = await this.canUserDeleteTask(taskId, userId);
    if (!canDelete) {
      throw new Error('Only the creator or team leader can delete this task');
    }

    await prisma.task.delete({
      where: { id: taskId }
    });
  }

  async getTaskById(taskId: string, userId: string): Promise<TaskResponse> {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        team: {
          select: {
            id: true,
            name: true
          }
        },
        attachments: {
          include: {
            uploader: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (!task) {
      throw new Error('Task not found');
    }

    // Check if user has permission to view this task
    const canView = task.creatorId === userId || 
                   task.assigneeId === userId ||
                   (task.team && await this.isUserInTeam(task.team.id, userId));

    if (!canView) {
      throw new Error('Access denied');
    }

    return this.formatTaskResponse(task);
  }

  // Updated to support query parameters (dossier page requirement)
  async getUserTasks(userId: string, query?: TaskQuery | string): Promise<TaskResponse[]> {
    // Handle both string (legacy) and TaskQuery object
    let status: string | undefined;
    let page = 1;
    let limit = 10;
    let sortBy = 'createdAt';
    let sortOrder = 'desc';
    let priority: string | undefined;

    if (typeof query === 'string') {
      status = query;
    } else if (query) {
      page = query.page ? Number(query.page) : 1;
      limit = query.limit ? Number(query.limit) : 10;
      sortBy = query.sortBy || 'createdAt';
      sortOrder = query.sortOrder || 'desc';
      status = query.status;
      priority = query.priority;
    }

    const skip = (page - 1) * limit;

    const whereCondition: any = {
      OR: [
        { creatorId: userId },
        { assigneeId: userId },
        {
          team: {
            members: {
              some: {
                userId: userId
              }
            }
          }
        }
      ]
    };

    if (status) {
      whereCondition.status = status;
    }

    if (priority) {
      whereCondition.priority = priority;
    }

    const tasks = await prisma.task.findMany({
      where: whereCondition,
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        team: {
          select: {
            id: true,
            name: true
          }
        },
        attachments: {
          include: {
            uploader: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      },
      skip,
      take: limit,
      orderBy: {
        [sortBy]: sortOrder
      }
    });

    return tasks.map(task => this.formatTaskResponse(task));
  }

  // Enhanced task statistics with productivity metrics (dossier page 11)
  async getUserTaskStats(userId: string): Promise<TaskStats> {
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { creatorId: userId },
          { assigneeId: userId }
        ]
      },
      select: {
        id: true,
        status: true,
        dueDate: true,
        createdAt: true,
        completedAt: true
      }
    });

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Initialize stats
    const stats: TaskStats = {
      total: tasks.length,
      byStatus: {
        TODO: 0,
        IN_PROGRESS: 0,
        DONE: 0
      },
      overdue: 0,
      dueToday: 0,
      dueThisWeek: 0,
      completedThisWeek: 0,
      completedThisMonth: 0,
      productivityMetrics: {
        averageCompletionTime: 0,
        tasksPerWeek: 0,
        completionRate: 0
      }
    };

    // Calculate statistics
    tasks.forEach(task => {
      // Count by status
      if (task.status === 'TODO') stats.byStatus.TODO++;
      else if (task.status === 'IN_PROGRESS') stats.byStatus.IN_PROGRESS++;
      else if (task.status === 'DONE') stats.byStatus.DONE++;

      // Check overdue tasks
      if (task.dueDate) {
        const dueDate = new Date(task.dueDate);
        
        if (dueDate < now && task.status !== 'DONE') {
          stats.overdue++;
        }
        
        if (dueDate.toDateString() === today.toDateString()) {
          stats.dueToday++;
        }
        
        if (dueDate >= weekStart && dueDate < weekEnd) {
          stats.dueThisWeek++;
        }
      }

      // Count completed tasks
      if (task.completedAt) {
        const completedDate = new Date(task.completedAt);
        
        if (completedDate >= weekStart && completedDate < weekEnd) {
          stats.completedThisWeek++;
        }
        
        if (completedDate >= monthStart) {
          stats.completedThisMonth++;
        }
      }
    });

    // Calculate productivity metrics
    const completedTasks = tasks.filter(t => t.status === 'DONE' && t.completedAt);
    
    if (completedTasks.length > 0) {
      // Average completion time in days
      const completionTimes = completedTasks
        .map(t => {
          if (t.completedAt) {
            const created = new Date(t.createdAt);
            const completed = new Date(t.completedAt);
            return (completed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
          }
          return 0;
        })
        .filter(time => time > 0);
      
      if (completionTimes.length > 0) {
        stats.productivityMetrics.averageCompletionTime = 
          Math.round(completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length * 10) / 10;
      }

      // Completion rate
      stats.productivityMetrics.completionRate = 
        Math.round((completedTasks.length / tasks.length) * 100);

      // Tasks completed per week (last 4 weeks average)
      const fourWeeksAgo = new Date(now);
      fourWeeksAgo.setDate(now.getDate() - 28);
      const recentCompleted = completedTasks.filter(t => 
        t.completedAt && new Date(t.completedAt) >= fourWeeksAgo
      );
      stats.productivityMetrics.tasksPerWeek = Math.round(recentCompleted.length / 4 * 10) / 10;
    }

    return stats;
  }

  // Get overdue tasks (dossier page 11)
  async getOverdueTasks(userId: string): Promise<TaskResponse[]> {
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { creatorId: userId },
          { assigneeId: userId },
          {
            team: {
              members: {
                some: {
                  userId: userId
                }
              }
            }
          }
        ],
        dueDate: {
          lt: new Date()
        },
        status: {
          not: 'DONE'
        }
      },
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        team: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        dueDate: 'asc'
      }
    });

    return tasks.map(task => this.formatTaskResponse(task));
  }

  // Get productivity metrics (dossier page 11)
  async getProductivityMetrics(userId: string, period: 'daily' | 'weekly' | 'monthly'): Promise<ProductivityMetrics> {
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'daily':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'weekly':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }

    const [completedTasks, createdTasks] = await Promise.all([
      prisma.task.findMany({
        where: {
          OR: [
            { creatorId: userId },
            { assigneeId: userId }
          ],
          completedAt: {
            gte: startDate,
            lte: now
          },
          status: 'DONE'
        },
        select: {
          createdAt: true,
          completedAt: true
        }
      }),
      prisma.task.count({
        where: {
          creatorId: userId,
          createdAt: {
            gte: startDate,
            lte: now
          }
        }
      })
    ]);

    // Calculate average completion time
    let totalCompletionTime = 0;
    let validCompletions = 0;
    
    completedTasks.forEach(task => {
      if (task.completedAt) {
        const completionTime = task.completedAt.getTime() - task.createdAt.getTime();
        totalCompletionTime += completionTime;
        validCompletions++;
      }
    });

    const averageCompletionTime = validCompletions > 0 
      ? totalCompletionTime / validCompletions / (1000 * 60 * 60 * 24) // in days
      : 0;

    const daysInPeriod = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;

    return {
      period,
      startDate: startDate.toISOString(),
      endDate: now.toISOString(),
      tasksCompleted: completedTasks.length,
      tasksCreated: createdTasks,
      averageCompletionTime: Math.round(averageCompletionTime * 10) / 10,
      completedPerDay: Math.round((completedTasks.length / daysInPeriod) * 10) / 10,
      createdPerDay: Math.round((createdTasks / daysInPeriod) * 10) / 10
    };
  }

  // Check if user can modify task (dossier page 11)
  async canUserModifyTask(taskId: string, userId: string): Promise<boolean> {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        OR: [
          { creatorId: userId },
          { assigneeId: userId },
          {
            team: {
              members: {
                some: {
                  userId: userId
                }
              }
            }
          }
        ]
      }
    });
    
    return !!task;
  }

  // Check if user can delete task (dossier page 11)
  async canUserDeleteTask(taskId: string, userId: string): Promise<boolean> {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        OR: [
          { creatorId: userId }, // Creator can delete
          {
            team: {
              members: {
                some: {
                  userId: userId,
                  role: 'LEADER' // Team leader can delete
                }
              }
            }
          },
          {
            team: {
              ownerId: userId // Team owner can delete
            }
          }
        ]
      }
    });
    
    return !!task;
  }

  // Helper method to check if user is in team
  private async isUserInTeam(teamId: string, userId: string): Promise<boolean> {
    const membership = await prisma.teamMember.findFirst({
      where: {
        teamId: teamId,
        userId: userId
      }
    });
    return !!membership;
  }

  private formatTaskResponse(task: any): TaskResponse {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate?.toISOString(),
      completedAt: task.completedAt?.toISOString(),
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      assignee: task.assignee,
      creator: task.creator,
      team: task.team || undefined
    };
  }
}
