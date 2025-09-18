import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import {
  validateCreateTask,
  validateUpdateTask,
  validateIdParam,
  validateQuery
} from '../middleware/validation';
import { TaskService } from '../services/taskService';

const router = Router();
const taskService = new TaskService();

// Import notification service if available
let notificationService: any = null;
export const setTaskNotificationService = (service: any) => {
  notificationService = service;
};

/**
 * @swagger
 * /tasks:
 *   post:
 *     summary: Create a new task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [LOW, MEDIUM, HIGH, URGENT]
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [TODO, IN_PROGRESS, DONE]
 *               assigneeId:
 *                 type: number
 *               teamId:
 *                 type: number
 */
router.post('/', authenticate, validateCreateTask, async (req: AuthRequest, res: Response) => {
  try {
    // Add automatic creator assignment as per dossier page 11
    const taskData = {
      ...req.body,
      creatorId: req.user!.userId,
      status: req.body.status || 'TODO',
      priority: req.body.priority || 'MEDIUM'
    };
    
    const task = await taskService.createTask(taskData, req.user!.userId);
    
    // Send notification if task is assigned (as per dossier page 12)
    if (task.assignee && task.assignee.id !== req.user!.userId && notificationService) {
      await notificationService.createNotification(
        task.assignee.id,
        'TASK_ASSIGNED',
        `You have been assigned a new task: ${task.title}`,
        { taskId: task.id }
      );
    }
    
    res.status(201).json({ success: true, data: task });
  } catch (error: any) {
    console.error('Task creation error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks:
 *   get:
 *     summary: Get all tasks for the authenticated user
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, updatedAt, dueDate, priority, status, title]
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [TODO, IN_PROGRESS, DONE]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [LOW, MEDIUM, HIGH, URGENT]
 */
router.get('/', authenticate, validateQuery, async (req: AuthRequest, res: Response) => {
  try {
    const tasks = await taskService.getUserTasks(req.user!.userId, req.query);
    res.json({ success: true, data: tasks });
  } catch (error: any) {
    console.error('Get tasks error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks/stats:
 *   get:
 *     summary: Get task statistics for the authenticated user
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stats', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Get task statistics as per dossier page 11
    const stats = await taskService.getUserTaskStats(req.user!.userId);
    res.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks/overdue:
 *   get:
 *     summary: Get overdue tasks for the authenticated user
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 */
router.get('/overdue', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Get overdue tasks as per dossier page 11
    const overdueTasks = await taskService.getOverdueTasks(req.user!.userId);
    res.json({ success: true, data: overdueTasks });
  } catch (error: any) {
    console.error('Get overdue tasks error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks/{id}:
 *   get:
 *     summary: Get task by ID
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
router.get('/:id', authenticate, validateIdParam, async (req: AuthRequest, res: Response) => {
  try {
    const task = await taskService.getTaskById(req.params.id, req.user!.userId);
    res.json({ success: true, data: task });
  } catch (error: any) {
    console.error('Get task error:', error);
    res.status(404).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks/{id}:
 *   put:
 *     summary: Update task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
router.put('/:id', authenticate, validateIdParam, validateUpdateTask, async (req: AuthRequest, res: Response) => {
  try {
    // Check permissions as per dossier page 11
    const hasPermission = await taskService.canUserModifyTask(req.params.id, req.user!.userId);
    if (!hasPermission) {
      return res.status(403).json({ 
        success: false, 
        error: 'You do not have permission to modify this task' 
      });
    }
    
    const oldTask = await taskService.getTaskById(req.params.id, req.user!.userId);
    
    // Handle automatic DONE status with timestamp as per dossier page 11
    const updateData = { ...req.body };
    if (req.body.status === 'DONE' && oldTask && oldTask.status !== 'DONE') {
      updateData.completedAt = new Date();
    }
    
    const task = await taskService.updateTask(req.params.id, updateData, req.user!.userId);
    
    // Send notifications for status changes as per dossier page 12
    if (oldTask && task.status !== oldTask.status && task.status === 'DONE' && notificationService) {
      if (task.creator && task.creator.id !== req.user!.userId) {
        await notificationService.createNotification(
          task.creator.id,
          'TASK_COMPLETED',
          `Task "${task.title}" has been completed`,
          { taskId: task.id }
        );
      }
    }
    
    res.json({ success: true, data: task });
  } catch (error: any) {
    console.error('Task update error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks/{id}:
 *   delete:
 *     summary: Delete task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
router.delete('/:id', authenticate, validateIdParam, async (req: AuthRequest, res: Response) => {
  try {
    // Check permissions - only creator or team leader can delete as per dossier page 11
    const hasPermission = await taskService.canUserDeleteTask(req.params.id, req.user!.userId);
    if (!hasPermission) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only the creator or team leader can delete this task' 
      });
    }
    
    await taskService.deleteTask(req.params.id, req.user!.userId);
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error: any) {
    console.error('Delete task error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * @swagger
 * /tasks/productivity/monthly:
 *   get:
 *     summary: Get monthly productivity metrics
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 */
router.get('/productivity/monthly', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Get productivity metrics as per dossier page 11
    const metrics = await taskService.getProductivityMetrics(req.user!.userId, 'monthly');
    res.json({ success: true, data: metrics });
  } catch (error: any) {
    console.error('Get productivity metrics error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
