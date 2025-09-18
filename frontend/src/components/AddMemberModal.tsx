import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Box,
} from '@mui/material';
import teamService, { AddMemberData } from '../services/teamService';

interface AddMemberModalProps {
  open: boolean;
  onClose: () => void;
  onMemberAdded: () => void;
  teamId: string;
  teamName: string;
}

const AddMemberModal: React.FC<AddMemberModalProps> = ({ 
  open, 
  onClose, 
  onMemberAdded, 
  teamId, 
  teamName 
}) => {
  const [formData, setFormData] = useState<AddMemberData>({
    email: '',
    role: 'MEMBER',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (field: keyof AddMemberData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await teamService.addMember(teamId, formData);
      onMemberAdded();
      onClose();
      
      // Reset form
      setFormData({
        email: '',
        role: 'MEMBER',
      });
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      email: '',
      role: 'MEMBER',
    });
    setError('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add Member to {teamName}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        
        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            autoFocus
            margin="normal"
            label="Email Address"
            type="email"
            fullWidth
            required
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            disabled={loading}
            helperText="Enter the email address of the user you want to invite"
          />
          
          <FormControl fullWidth margin="normal">
            <InputLabel>Role</InputLabel>
            <Select
              value={formData.role}
              label="Role"
              onChange={(e) => handleInputChange('role', e.target.value)}
              disabled={loading}
            >
              <MenuItem value="MEMBER">Member</MenuItem>
              <MenuItem value="LEADER">Leader</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? <CircularProgress size={20} /> : 'Add Member'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddMemberModal;