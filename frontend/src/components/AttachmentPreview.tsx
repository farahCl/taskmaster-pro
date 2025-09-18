import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Box,
  Typography,
  DialogActions,
  Button,
} from '@mui/material';
import {
  Close as CloseIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { Attachment } from '../services/attachmentService';
import attachmentService from '../services/attachmentService';

interface AttachmentPreviewProps {
  attachment: Attachment | null;
  open: boolean;
  onClose: () => void;
}

const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({
  attachment,
  open,
  onClose,
}) => {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (attachment && attachment.mimetype.startsWith('image/') && open) {
      loadImageUrl();
    }
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [attachment, open]);

  const loadImageUrl = async () => {
    if (!attachment) return;
    
    try {
      setLoading(true);
      const url = await attachmentService.getAttachmentUrl(attachment.id);
      setImageUrl(url);
    } catch (error) {
      console.error('Failed to load image:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (attachment) {
      await attachmentService.downloadAttachment(attachment.id);
    }
  };

  if (!attachment) return null;

  const isImage = attachment.mimetype.startsWith('image/');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { minHeight: '60vh' }
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" noWrap>
            {attachment.originalName}
          </Typography>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {isImage ? (
          loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
              <Typography>Loading image...</Typography>
            </Box>
          ) : (
            <Box display="flex" justifyContent="center" alignItems="center">
              <img
                src={imageUrl}
                alt={attachment.originalName}
                style={{
                  maxWidth: '100%',
                  maxHeight: '70vh',
                  objectFit: 'contain',
                }}
              />
            </Box>
          )
        ) : (
          <Box display="flex" flexDirection="column" alignItems="center" py={4}>
            <Typography variant="h2" sx={{ mb: 2 }}>
              {attachmentService.getFileIcon(attachment.mimetype)}
            </Typography>
            <Typography variant="h6" gutterBottom>
              {attachment.originalName}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {attachment.mimetype}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {attachmentService.formatFileSize(attachment.size)}
            </Typography>
          </Box>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button
          startIcon={<DownloadIcon />}
          onClick={handleDownload}
          variant="contained"
        >
          Download
        </Button>
        <Button onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AttachmentPreview;