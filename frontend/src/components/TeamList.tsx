import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import teamService, { Team } from '../services/teamService';
import TeamCard from './TeamCard';
import CreateTeamModal from './CreateTeamModal';
import AddMemberModal from './AddMemberModal';

const TeamList: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [addMemberModal, setAddMemberModal] = useState<{
    open: boolean;
    team: Team | null;
  }>({
    open: false,
    team: null
  });

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const fetchedTeams = await teamService.getTeams();
      console.log('Fetched teams:', fetchedTeams); //debug
      setTeams(fetchedTeams);
    } catch (error: any) {
      console.error('Team loading error:', error); //debug
      setError(error.response?.data?.error || 'Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = (team: Team) => {
    setAddMemberModal({
      open: true,
      team
    });
  };

  const closeAddMemberModal = () => {
    setAddMemberModal({
      open: false,
      team: null
    });
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            My Teams
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateModalOpen(true)}
          >
            Create Team
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : teams.length === 0 ? (
          <Box textAlign="center" p={4}>
            <Typography variant="h6" color="text.secondary">
              No teams found
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Create your first team to start collaborating!
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateModalOpen(true)}
            >
              Create Team
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            {teams.map((team) => (
              <Box key={team.id} sx={{ flex: '1 1 300px', minWidth: '300px', maxWidth: '400px' }}>
                <TeamCard
                  team={team}
                  onAddMember={handleAddMember}
                />
              </Box>
            ))}
          </Box>
        )}

        <CreateTeamModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onTeamCreated={loadTeams}
        />

        <AddMemberModal
          open={addMemberModal.open}
          onClose={closeAddMemberModal}
          onMemberAdded={loadTeams}
          teamId={addMemberModal.team?.id || ''}
          teamName={addMemberModal.team?.name || ''}
        />
      </Box>
    </Container>
  );
};

export default TeamList;