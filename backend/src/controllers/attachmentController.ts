import { Router, Response } from 'express';
import { AttachmentService } from '../services/attachmentService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();
const attachmentService = new AttachmentService();

// Upload attachment to task
router.post('/tasks/:taskId', authenticate, upload.array('files', 5), async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    const { taskId } = req.params;

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files uploaded'
      });
    }

    const attachments = await Promise.all(
      files.map(file => attachmentService.createAttachment(file, taskId, req.user!.userId))
    );

    res.status(201).json({
      success: true,
      message: 'Files uploaded successfully',
      data: attachments
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload files'
    });
  }
});

// Get task attachments
router.get('/tasks/:taskId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const attachments = await attachmentService.getTaskAttachments(req.params.taskId, req.user!.userId);
    res.json({
      success: true,
      data: attachments
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch attachments'
    });
  }
});

// Download attachment
router.get('/:id/download', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { filePath, originalName, mimetype } = await attachmentService.getAttachmentFile(
      req.params.id, 
      req.user!.userId
    );

    // Set proper headers for file serving
    res.setHeader('Content-Type', mimetype);
    res.setHeader('Content-Disposition', `inline; filename="${originalName}"`);
    res.sendFile(filePath);
  } catch (error) {
    res.status(404).json({
      success: false,
      error: error instanceof Error ? error.message : 'File not found'
    });
  }
});

// Delete attachment
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await attachmentService.deleteAttachment(req.params.id, req.user!.userId);
    res.json({
      success: true,
      message: 'Attachment deleted successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete attachment'
    });
  }
});

export default router;
