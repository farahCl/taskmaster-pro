import { Router, Response } from 'express';
import { NotificationService } from '../services/notificationService';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

let notificationService: NotificationService;

export const setNotificationService = (service: NotificationService) => {
  notificationService = service;
};

// Get user notifications
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await notificationService.getUserNotifications(req.user!.userId, unreadOnly);

    res.json({
      success: true,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch notifications'
    });
  }
});

// Mark notification as read
router.put('/:id/read', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await notificationService.markAsRead(req.params.id, req.user!.userId);

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark notification as read'
    });
  }
});

// Mark all notifications as read
router.put('/read-all', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await notificationService.markAllAsRead(req.user!.userId);

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark notifications as read'
    });
  }
});

// Test route for notifications
router.post('/test', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!notificationService) {
      return res.status(500).json({ error: 'Notification service not available' });
    }

    await notificationService.createNotification({
      title: 'Test Notification',
      message: 'This is a test notification to verify the system works',
      type: 'TASK_ASSIGNED',
      userId: req.user!.userId
    });

    res.json({
      success: true,
      message: 'Test notification created'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create test notification'
    });
  }
});

export default router;
