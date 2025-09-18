import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Assignment as TaskIcon,
  Group as TeamIcon,
  People as PeopleIcon,
  TrendingUp as TrendingUpIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import taskService, { TaskStats } from '../services/taskService';
import teamService, { Team } from '../services/teamService';

interface TeamStats {
  totalTeams: number;
  ownedTeams: number;
  memberTeams: number;
}

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [taskStats, setTaskStats] = useState<TaskStats>({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
  });
  
  const [teamStats, setTeamStats] = useState<TeamStats>({
    totalTeams: 0,
    ownedTeams: 0,
    memberTeams: 0,
  });
  
  const [recentTeams, setRecentTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load task statistics
      const taskStatsData = await taskService.getTaskStats();
      setTaskStats(taskStatsData);
      
      // Load team data
      const teams = await teamService.getTeams();
      setRecentTeams(teams.slice(0, 3)); // Show only 3 most recent teams
      
      // Calculate team statistics
      const ownedTeams = teams.filter(team => team.owner.id === user?.id).length;
      const memberTeams = teams.filter(team => team.owner.id !== user?.id).length;
      
      setTeamStats({
        totalTeams: teams.length,
        ownedTeams,
        memberTeams,
      });
      
    } catch (error: any) {
      setError('Failed to load dashboard data');
      console.error('Dashboard loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const calculateCompletionRate = () => {
    if (taskStats.totalTasks === 0) return 0;
    return Math.round((taskStats.completedTasks / taskStats.totalTasks) * 100);
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        {/* Header */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h4" component="h1">
                Welcome back, {user?.firstName}!
              </Typography>
              <Typography variant="body1" sx={{ mt: 1 }} color="text.secondary">
                {user?.email} | {user?.role}
              </Typography>
            </Box>
            <Button variant="outlined" onClick={handleLogout}>
              Logout
            </Button>
          </Box>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Statistics Cards */}
        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mb: 4 }}>
          <Box sx={{ flex: '1 1 250px', minWidth: '200px' }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <TaskIcon color="primary" fontSize="large" />
                  <Box>
                    <Typography variant="h4" color="primary">
                      {taskStats.pendingTasks}
                    </Typography>
                    <Typography color="text.secondary">Active Tasks</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {taskStats.overdueTasks} overdue
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ flex: '1 1 250px', minWidth: '200px' }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <TrendingUpIcon color="primary" fontSize="large" />
                  <Box>
                    <Typography variant="h4" color="primary">
                      {calculateCompletionRate()}%
                    </Typography>
                    <Typography color="text.secondary">Completion Rate</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {taskStats.completedTasks} of {taskStats.totalTasks} tasks
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>

          <Box sx={{ flex: '1 1 250px', minWidth: '200px' }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <TeamIcon color="primary" fontSize="large" />
                  <Box>
                    <Typography variant="h4" color="primary">
                      {teamStats.totalTeams}
                    </Typography>
                    <Typography color="text.secondary">Teams</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {teamStats.ownedTeams} owned, {teamStats.memberTeams} member
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </Box>

        {/* Quick Actions */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h5" gutterBottom>
            Quick Actions
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button 
              variant="contained" 
              startIcon={<AddIcon />}
              onClick={() => navigate('/tasks')}
            >
              Create Task
            </Button>
            <Button 
              variant="contained" 
              startIcon={<TeamIcon />}
              onClick={() => navigate('/teams')}
            >
              Create Team
            </Button>
            <Button 
              variant="outlined" 
              startIcon={<TaskIcon />}
              onClick={() => navigate('/tasks')}
            >
              View All Tasks
            </Button>
            <Button 
              variant="outlined" 
              startIcon={<PeopleIcon />}
              onClick={() => navigate('/teams')}
            >
              Manage Teams
            </Button>
            {user?.role === 'ADMIN' && (
              <Button 
                variant="outlined" 
                color="secondary"
                onClick={() => navigate('/admin')}
              >
                Admin Dashboard
              </Button>
            )}
          </Box>
        </Paper>

        {/* Recent Teams */}
        {recentTeams.length > 0 && (
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h5">
                Your Teams
              </Typography>
              <Button 
                size="small" 
                onClick={() => navigate('/teams')}
              >
                View All
              </Button>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {recentTeams.map((team) => (
                <Card key={team.id} sx={{ minWidth: '250px', flex: '1 1 250px' }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      {team.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" paragraph>
                      {team.description || 'No description'}
                    </Typography>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" color="text.secondary">
                        {team.members?.length || 0} members
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {team.owner.id === user?.id ? 'Owner' : 'Member'}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Paper>
        )}

        {/* Performance Summary */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>
            Performance Summary
          </Typography>
          <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Total Tasks Completed
              </Typography>
              <Typography variant="h6">
                {taskStats.completedTasks}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Teams Owned
              </Typography>
              <Typography variant="h6">
                {teamStats.ownedTeams}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Overdue Tasks
              </Typography>
              <Typography variant="h6" color={taskStats.overdueTasks > 0 ? 'error' : 'text.primary'}>
                {taskStats.overdueTasks}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Team Collaborations
              </Typography>
              <Typography variant="h6">
                {teamStats.memberTeams}
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Dashboard;