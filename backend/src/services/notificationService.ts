import { PrismaClient } from '@prisma/client';
import { Server as SocketIOServer } from 'socket.io';

const prisma = new PrismaClient();

export interface NotificationData {
  title: string;
  message: string;
  type: 'TASK_ASSIGNED' | 'TASK_COMPLETED' | 'TASK_OVERDUE' | 'TEAM_INVITE' | 'COMMENT_ADDED';
  userId: string;
  metadata?: any;
}

export class NotificationService {
  private io: SocketIOServer;

  constructor(io: SocketIOServer) {
    this.io = io;
  }

  async createNotification(data: NotificationData): Promise<void> {
    // Create notification in database
    const notification = await prisma.notification.create({
      data: {
        title: data.title,
        message: data.message,
        type: data.type,
        userId: data.userId
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Send real-time notification
    this.io.to(`user_${data.userId}`).emit('notification', {
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString()
    });
  }

  async getUserNotifications(userId: string, unreadOnly: boolean = false) {
    const whereCondition: any = { userId };
    if (unreadOnly) {
      whereCondition.isRead = false;
    }

    const notifications = await prisma.notification.findMany({
      where: whereCondition,
      orderBy: {
        createdAt: 'desc'
      },
      take: 50
    });

    return notifications.map(notification => ({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString()
    }));
  }

  async markAsRead(notificationId: string, userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId: userId
      },
      data: {
        isRead: true
      }
    });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        userId: userId,
        isRead: false
      },
      data: {
        isRead: true
      }
    });
  }

  // Helper methods for common notifications
  async notifyTaskAssigned(taskId: string, assigneeId: string, assignerName: string): Promise<void> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { title: true }
  });

  if (task) {
    await this.createNotification({
      title: 'New Task Assigned',
      message: `${assignerName} assigned you the task: ${task.title}`,
      type: 'TASK_ASSIGNED',
      userId: assigneeId,
      metadata: { taskId }
    });
  }
}

  async notifyTaskCompleted(taskId: string, creatorId: string, completerName: string): Promise<void> {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { title: true }
    });

    if (task) {
      await this.createNotification({
        title: 'Task Completed',
        message: `${completerName} completed the task: ${task.title}`,
        type: 'TASK_COMPLETED',
        userId: creatorId,
        metadata: { taskId }
      });
    }
  }
}
