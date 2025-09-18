import React, { useState } from 'react';
import {
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Typography,
  Box,
  Chip,
  Avatar,
} from '@mui/material';
import {
  Download as DownloadIcon,
  Delete as DeleteIcon,
  Visibility as PreviewIcon,
} from '@mui/icons-material';
import { Attachment } from '../services/attachmentService';
import attachmentService from '../services/attachmentService';
import AttachmentPreview from './AttachmentPreview';

interface AttachmentListProps {
  attachments: Attachment[];
  onDelete: (attachmentId: string) => void;
  canDelete?: boolean;
}

const AttachmentList: React.FC<AttachmentListProps> = ({ 
  attachments, 
  onDelete, 
  canDelete = true 
}) => {
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleDownload = async (attachment: Attachment) => {
    try {
      await attachmentService.downloadAttachment(attachment.id);
    } catch (error) {
      console.error('Failed to download attachment:', error);
    }
  };

  const handlePreview = (attachment: Attachment) => {
    setPreviewAttachment(attachment);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    setPreviewAttachment(null);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getFilePreview = (attachment: Attachment) => {
    if (attachment.mimetype.startsWith('image/')) {
      return (
        <Avatar
          sx={{ width: 40, height: 40 }}
          variant="rounded"
        >
          🖼️
        </Avatar>
      );
    }
    
    return (
      <Avatar
        sx={{ width: 40, height: 40 }}
        variant="rounded"
      >
        <Typography sx={{ fontSize: '1.2rem' }}>
          {attachmentService.getFileIcon(attachment.mimetype)}
        </Typography>
      </Avatar>
    );
  };

  if (attachments.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 3 }}>
        <Typography color="text.secondary">
          No attachments yet
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <List>
        {attachments.map((attachment) => (
          <ListItem key={attachment.id} divider>
            <ListItemIcon>
              {getFilePreview(attachment)}
            </ListItemIcon>
            
            <ListItemText
              primary={
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="subtitle2" noWrap sx={{ maxWidth: 200 }}>
                    {attachment.originalName}
                  </Typography>
                  <Chip 
                    label={attachmentService.formatFileSize(attachment.size)} 
                    size="small" 
                    variant="outlined" 
                  />
                </Box>
              }
              secondary={
                <Box>
                  <Typography variant="caption" display="block">
                    Uploaded by {attachment.uploader.firstName} {attachment.uploader.lastName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(attachment.uploadedAt)}
                  </Typography>
                </Box>
              }
            />
            
            <ListItemSecondaryAction>
              <IconButton
                size="small"
                onClick={() => handlePreview(attachment)}
                sx={{ mr: 0.5 }}
              >
                <PreviewIcon />
              </IconButton>
              
              <IconButton
                size="small"
                onClick={() => handleDownload(attachment)}
                sx={{ mr: 0.5 }}
              >
                <DownloadIcon />
              </IconButton>
              
              {canDelete && (
                <IconButton
                  size="small"
                  onClick={() => onDelete(attachment.id)}
                  color="error"
                >
                  <DeleteIcon />
                </IconButton>
              )}
            </ListItemSecondaryAction>
          </ListItem>
        ))}
      </List>

      <AttachmentPreview
        attachment={previewAttachment}
        open={previewOpen}
        onClose={handleClosePreview}
      />
    </>
  );
};

export default AttachmentList;