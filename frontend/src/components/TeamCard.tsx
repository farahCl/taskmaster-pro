import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  IconButton,
  Avatar,
  AvatarGroup,
} from '@mui/material';
import {
  Group as GroupIcon,
  Assignment as TaskIcon,
  PersonAdd as AddPersonIcon,
} from '@mui/icons-material';
import { Team } from '../services/teamService';
import { useAuth } from '../contexts/AuthContext';

interface TeamCardProps {
  team: Team;
  onAddMember: (team: Team) => void;
}

const TeamCard: React.FC<TeamCardProps> = ({ team, onAddMember }) => {
  const { user } = useAuth();

  const isOwner = team.owner.id === user?.id;
  const isLeader = team.members.some(
    member => member.user.id === user?.id && member.role === 'LEADER'
  );
  const canAddMembers = isOwner || isLeader;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Safe access to counts
  const taskCount = team._count?.tasks || 0;
  const memberCount = team._count?.members || team.members?.length || 0;

  return (
    <Card sx={{ mb: 2, height: '100%' }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box flex={1}>
            <Typography variant="h6" gutterBottom>
              {team.name}
            </Typography>
            
            {team.description && (
              <Typography variant="body2" color="text.secondary" paragraph>
                {team.description}
              </Typography>
            )}
          </Box>
          
          {canAddMembers && (
            <IconButton 
              onClick={() => onAddMember(team)}
              size="small"
              sx={{ ml: 1 }}
            >
              <AddPersonIcon />
            </IconButton>
          )}
        </Box>
        
        <Box display="flex" gap={1} flexWrap="wrap" mb={2}>
          <Chip 
            icon={<GroupIcon />}
            label={`${memberCount} members`}
            size="small"
            variant="outlined"
          />
          <Chip 
            icon={<TaskIcon />}
            label={`${taskCount} tasks`}
            size="small"
            variant="outlined"
          />
          {isOwner && (
            <Chip 
              label="Owner"
              size="small"
              color="primary"
            />
          )}
        </Box>

        <Box mb={2}>
          <Typography variant="subtitle2" gutterBottom>
            Team Members
          </Typography>
          <AvatarGroup max={4}>
            {team.members.map((member) => (
              <Avatar 
                key={member.id}
                sx={{ width: 32, height: 32 }}
                title={`${member.user.firstName} ${member.user.lastName} (${member.role})`}
              >
                {member.user.firstName[0]}{member.user.lastName[0]}
              </Avatar>
            ))}
          </AvatarGroup>
        </Box>

        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="text.secondary">
            Created {formatDate(team.createdAt)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            by {team.owner.firstName} {team.owner.lastName}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default TeamCard;