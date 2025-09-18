import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import taskService, { Task } from '../services/taskService';
import TaskCard from './TaskCard';
import CreateTaskModal from './CreateTaskModal';
import EditTaskModal from './EditTaskModal';

const TaskList: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModal, setEditModal] = useState<{
    open: boolean;
    task: Task | null;
  }>({
    open: false,
    task: null
  });

  const statusFilters = ['all', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
  const statusLabels = ['All Tasks', 'To Do', 'In Progress', 'In Review', 'Completed'];

  // Load tasks effect - properly structured to avoid dependency warnings
  useEffect(() => {
    const loadTasks = async () => {
      try {
        setLoading(true);
        const status = activeTab === 0 ? undefined : statusFilters[activeTab];
        const fetchedTasks = await taskService.getTasks(status);
        setTasks(fetchedTasks);
      } catch (error: any) {
        setError(error.response?.data?.error || 'Failed to load tasks');
      } finally {
        setLoading(false);
      }
    };

    loadTasks();
  }, [activeTab]);

  // Separate function for manual task loading (called after updates)
  const refreshTasks = async () => {
    try {
      const status = activeTab === 0 ? undefined : statusFilters[activeTab];
      const fetchedTasks = await taskService.getTasks(status);
      setTasks(fetchedTasks);
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to refresh tasks');
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: Task['status']) => {
    try {
      await taskService.updateTask(taskId, { status: newStatus });
      await refreshTasks();
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to update task');
    }
  };

  const handleEdit = (task: Task) => {
    setEditModal({
      open: true,
      task
    });
  };

  const closeEditModal = () => {
    setEditModal({
      open: false,
      task: null
    });
  };

  const handleDelete = async (taskId: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await taskService.deleteTask(taskId);
        await refreshTasks();
      } catch (error: any) {
        setError(error.response?.data?.error || 'Failed to delete task');
      }
    }
  };

  const handleTaskCreated = async () => {
    await refreshTasks();
  };

  const handleTaskUpdated = async () => {
    await refreshTasks();
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            My Tasks
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateModalOpen(true)}
          >
            Create Task
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
            {statusLabels.map((label, index) => (
              <Tab key={index} label={label} />
            ))}
          </Tabs>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : tasks.length === 0 ? (
          <Box textAlign="center" p={4}>
            <Typography variant="h6" color="text.secondary">
              No tasks found
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Create your first task to get started!
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateModalOpen(true)}
            >
              Create Task
            </Button>
          </Box>
        ) : (
          <Box>
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onStatusChange={handleStatusChange}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </Box>
        )}

        <CreateTaskModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onTaskCreated={handleTaskCreated}
        />

        <EditTaskModal
          open={editModal.open}
          task={editModal.task}
          onClose={closeEditModal}
          onTaskUpdated={handleTaskUpdated}
        />
      </Box>
    </Container>
  );
};

export default TaskList;