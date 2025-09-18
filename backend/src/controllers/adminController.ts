import { Router, Response } from 'express';
import { AdminService } from '../services/adminService';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth';

const router = Router();
const adminService = new AdminService();

// All admin routes require ADMIN role
router.use(authenticate);
router.use(requireRole(['ADMIN']));

// Get dashboard statistics
router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    const [userStats, systemStats] = await Promise.all([
      adminService.getUserStats(),
      adminService.getSystemStats()
    ]);

    res.json({
      success: true,
      data: {
        users: userStats,
        system: systemStats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics'
    });
  }
});

// Get all users with pagination
router.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await adminService.getAllUsers(page, limit);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch users'
    });
  }
});

// Update user role
router.put('/users/:id/role', async (req: AuthRequest, res: Response) => {
  try {
    const { role } = req.body;
    await adminService.updateUserRole(req.params.id, role, req.user!.userId);

    res.json({
      success: true,
      message: 'User role updated successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update user role'
    });
  }
});

// Toggle user active status
router.put('/users/:id/toggle-status', async (req: AuthRequest, res: Response) => {
  try {
    await adminService.toggleUserStatus(req.params.id, req.user!.userId);

    res.json({
      success: true,
      message: 'User status updated successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update user status'
    });
  }
});

// Get activity logs
router.get('/activity', async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const activities = await adminService.getActivityLogs(limit);

    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch activity logs'
    });
  }
});

export default router;
