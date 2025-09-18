import { Router, Response } from 'express';
import { TeamService } from '../services/teamService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validateTeam } from '../middleware/security';

const router = Router();
const teamService = new TeamService();

let notificationService: any = null;

export const setTeamNotificationService = (service: any) => {
  notificationService = service;
};

// Create team with validation
router.post('/', authenticate, validateTeam, async (req: AuthRequest, res: Response) => {
  try {
    const team = await teamService.createTeam(req.body, req.user!.userId);
    res.status(201).json({ success: true, data: team });
  } catch (error: any) {
    console.error('Team creation error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// Get all teams for the authenticated user
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const teams = await teamService.getUserTeams(req.user!.userId);
    res.json({ success: true, data: teams });
  } catch (error: any) {
    console.error('Get teams error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get team by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const team = await teamService.getTeamById(req.params.id, req.user!.userId);
    res.json({ success: true, data: team });
  } catch (error: any) {
    console.error('Get team error:', error);
    res.status(404).json({ success: false, error: error.message });
  }
});

// Update team with validation
router.put('/:id', authenticate, validateTeam, async (req: AuthRequest, res: Response) => {
  try {
    const team = await teamService.updateTeam(req.params.id, req.body, req.user!.userId);
    res.json({ success: true, data: team });
  } catch (error: any) {
    console.error('Team update error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// Get user's teams
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const teams = await teamService.getUserTeams(req.user!.userId);
    res.json({
      success: true,
      data: teams
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch teams'
    });
  }
});

// Add team member
router.post('/:id/members', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await teamService.addMemberByEmail(req.params.id, req.body, req.user!.userId);
    
    // Send notification to the added user
    if (notificationService) {
      console.log('Notification would be sent here');
      // Note: We need the actual user ID, not email for notifications
      // This requires updating the team service to return the added user's ID
    }
    
    res.json({
      success: true,
      message: 'Member added successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add member'
    });
  }
});

// Remove team member
router.delete('/:id/members/:memberId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await teamService.removeMember(req.params.id, req.params.memberId, req.user!.userId);
    res.json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to remove member'
    });
  }
});

// Delete team
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await teamService.deleteTeam(req.params.id, req.user!.userId);
    res.json({
      success: true,
      message: 'Team deleted successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete team'
    });
  }
});

export default router;
