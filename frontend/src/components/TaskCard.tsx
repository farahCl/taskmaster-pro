import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Alert,
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  AccessTime as TimeIcon,
  Person as PersonIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import { Task } from '../services/taskService';
import TaskAttachments from './TaskAttachments';

interface TaskCardProps {
  task: Task;
  onStatusChange: (taskId: string, status: Task['status']) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onStatusChange, onEdit, onDelete }) => {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'success';
      case 'MEDIUM': return 'warning';
      case 'HIGH': return 'error';
      case 'URGENT': return 'error';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'TODO': return 'default';
      case 'IN_PROGRESS': return 'primary';
      case 'IN_REVIEW': return 'warning';
      case 'DONE': return 'success';
      case 'CANCELLED': return 'error';
      default: return 'default';
    }
  };

  const formatDueDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Due today';
    } else if (diffDays === 1) {
      return 'Due tomorrow';
    } else if (diffDays === -1) {
      return '1 day overdue';
    } else if (diffDays < 0) {
      return `${Math.abs(diffDays)} days overdue`;
    } else if (diffDays <= 7) {
      return `Due in ${diffDays} days`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const isOverdue = task.dueDate && 
    new Date(task.dueDate) < new Date() && 
    task.status !== 'DONE' && 
    task.status !== 'CANCELLED';

  const isDueSoon = task.dueDate && !isOverdue && 
    new Date(task.dueDate).getTime() - new Date().getTime() < 24 * 60 * 60 * 1000; // 24 hours

  return (
    <Card 
      sx={{ 
        mb: 2, 
        border: isOverdue ? '2px solid' : '1px solid',
        borderColor: isOverdue ? 'error.main' : 'divider',
        backgroundColor: isOverdue ? 'error.light' : 'background.paper',
        '& .MuiCardContent-root': {
          backgroundColor: isOverdue ? 'rgba(244, 67, 54, 0.04)' : 'transparent'
        }
      }}
    >
      <CardContent>
        {isOverdue && (
          <Alert 
            severity="error" 
            icon={<WarningIcon />} 
            sx={{ mb: 2 }}
          >
            This task is overdue!
          </Alert>
        )}
        
        {isDueSoon && !isOverdue && (
          <Alert 
            severity="warning" 
            icon={<TimeIcon />} 
            sx={{ mb: 2 }}
          >
            Due soon - less than 24 hours remaining
          </Alert>
        )}

        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box flex={1}>
            <Typography variant="h6" gutterBottom>
              {task.title}
            </Typography>
            
            {task.description && (
              <Typography variant="body2" color="text.secondary" paragraph>
                {task.description}
              </Typography>
            )}
            
            <Box display="flex" gap={1} flexWrap="wrap" mb={1}>
              <Chip 
                label={task.status.replace('_', ' ')} 
                color={getStatusColor(task.status) as any}
                size="small"
              />
              <Chip 
                label={task.priority} 
                color={getPriorityColor(task.priority) as any}
                size="small"
              />
              {isOverdue && (
                <Chip 
                  label="OVERDUE" 
                  color="error"
                  size="small"
                  icon={<WarningIcon />}
                />
              )}
            </Box>
            
            <Box display="flex" flexDirection="column" gap={0.5}>
              {task.assignee && (
                <Box display="flex" alignItems="center" gap={0.5}>
                  <PersonIcon fontSize="small" color="action" />
                  <Typography variant="caption" color="text.secondary">
                    {task.assignee.firstName} {task.assignee.lastName}
                  </Typography>
                </Box>
              )}
              
              {task.dueDate && (
                <Box display="flex" alignItems="center" gap={0.5}>
                  <TimeIcon 
                    fontSize="small" 
                    color={isOverdue ? 'error' : isDueSoon ? 'warning' : 'action'} 
                  />
                  <Typography 
                    variant="caption" 
                    color={isOverdue ? 'error' : isDueSoon ? 'warning.main' : 'text.secondary'}
                    fontWeight={isOverdue || isDueSoon ? 'bold' : 'normal'}
                  >
                    {formatDueDate(task.dueDate)}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
          
          <IconButton onClick={handleMenuOpen}>
            <MoreVertIcon />
          </IconButton>
        </Box>

        <Box sx={{ mt: 2 }}>
          <TaskAttachments taskId={task.id} canUpload={true} />
        </Box>
        
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={() => { onEdit(task); handleMenuClose(); }}>
            Edit
          </MenuItem>
          {task.status !== 'IN_PROGRESS' && (
            <MenuItem onClick={() => { onStatusChange(task.id, 'IN_PROGRESS'); handleMenuClose(); }}>
              Mark In Progress
            </MenuItem>
          )}
          {task.status !== 'DONE' && (
            <MenuItem onClick={() => { onStatusChange(task.id, 'DONE'); handleMenuClose(); }}>
              Mark Complete
            </MenuItem>
          )}
          <MenuItem onClick={() => { onDelete(task.id); handleMenuClose(); }} sx={{ color: 'error.main' }}>
            Delete
          </MenuItem>
        </Menu>
      </CardContent>
    </Card>
  );
};

export default TaskCard;