import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Badge,
  Alert,
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  AttachFile as AttachFileIcon,
} from '@mui/icons-material';
import attachmentService, { Attachment } from '../services/attachmentService';
import FileUploadZone from './FileUploadZone';
import AttachmentList from './AttachmentList';

interface TaskAttachmentsProps {
  taskId: string;
  canUpload?: boolean;
}

const TaskAttachments: React.FC<TaskAttachmentsProps> = ({ 
  taskId, 
  canUpload = true 
}) => {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    loadAttachments();
  }, [taskId]);

  const loadAttachments = async () => {
    try {
      const data = await attachmentService.getTaskAttachments(taskId);
      setAttachments(data);
    } catch (error: any) {
      console.error('Failed to load attachments:', error);
      setError('Failed to load attachments');
    }
  };

  const handleFilesSelected = async (files: FileList) => {
    setUploading(true);
    setError('');

    try {
      const uploadedAttachments = await attachmentService.uploadFiles(taskId, files);
      setAttachments(prev => [...uploadedAttachments, ...prev]);
      setExpanded(true); // Expand to show newly uploaded files
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to upload files');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!window.confirm('Are you sure you want to delete this attachment?')) {
      return;
    }

    try {
      await attachmentService.deleteAttachment(attachmentId);
      setAttachments(prev => prev.filter(att => att.id !== attachmentId));
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to delete attachment');
    }
  };

  return (
    <Accordion 
      expanded={expanded} 
      onChange={(_, isExpanded) => setExpanded(isExpanded)}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box display="flex" alignItems="center" gap={1}>
          <Badge badgeContent={attachments.length} color="primary">
            <AttachFileIcon />
          </Badge>
          <Typography variant="subtitle1">
            Attachments
          </Typography>
        </Box>
      </AccordionSummary>
      
      <AccordionDetails>
        <Box>
          {canUpload && (
            <Box sx={{ mb: 3 }}>
              <FileUploadZone
                onFilesSelected={handleFilesSelected}
                uploading={uploading}
                error={error}
              />
            </Box>
          )}
          
          {error && !uploading && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          <AttachmentList
            attachments={attachments}
            onDelete={handleDeleteAttachment}
            canDelete={canUpload}
          />
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

export default TaskAttachments;