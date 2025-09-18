import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

export interface AttachmentResponse {
  id: string;
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  uploadedAt: string;
  uploader: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export class AttachmentService {
  async createAttachment(
    file: Express.Multer.File,
    taskId: string,
    uploaderId: string
  ): Promise<AttachmentResponse> {
    // Verify task exists and user has access
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        team: {
          include: {
            members: true
          }
        }
      }
    });

    if (!task) {
      throw new Error('Task not found');
    }

    // Check if user has access to this task
    const hasAccess = task.creatorId === uploaderId ||
                     task.assigneeId === uploaderId ||
                     task.team?.members.some(member => member.userId === uploaderId);

    if (!hasAccess) {
      throw new Error('Access denied to this task');
    }

    // Create attachment record
    const attachment = await prisma.attachment.create({
      data: {
        originalName: file.originalname,
        filename: file.filename,
        mimetype: file.mimetype,
        size: file.size,
        taskId,
        uploaderId
      },
      include: {
        uploader: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    return this.formatAttachmentResponse(attachment);
  }

  async getTaskAttachments(taskId: string, userId: string): Promise<AttachmentResponse[]> {
    // Verify user has access to task
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        team: {
          include: {
            members: true
          }
        }
      }
    });

    if (!task) {
      throw new Error('Task not found');
    }

    const hasAccess = task.creatorId === userId ||
                     task.assigneeId === userId ||
                     task.team?.members.some(member => member.userId === userId);

    if (!hasAccess) {
      throw new Error('Access denied to this task');
    }

    const attachments = await prisma.attachment.findMany({
      where: { taskId },
      include: {
        uploader: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: {
        uploadedAt: 'desc'
      }
    });

    return attachments.map(attachment => this.formatAttachmentResponse(attachment));
  }

  async deleteAttachment(attachmentId: string, userId: string): Promise<void> {
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: {
        task: {
          include: {
            team: {
              include: {
                members: true
              }
            }
          }
        }
      }
    });

    if (!attachment) {
      throw new Error('Attachment not found');
    }

    // Check permissions - only uploader, task creator, or team leaders can delete
    const canDelete = attachment.uploaderId === userId ||
                     attachment.task.creatorId === userId ||
                     attachment.task.team?.members.some(member => 
                       member.userId === userId && member.role === 'LEADER'
                     );

    if (!canDelete) {
      throw new Error('Insufficient permissions to delete this attachment');
    }

    // Delete file from filesystem
    const filePath = path.join(__dirname, '../../uploads', attachment.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete database record
    await prisma.attachment.delete({
      where: { id: attachmentId }
    });
  }

  async getAttachmentFile(attachmentId: string, userId: string): Promise<{
    filePath: string;
    originalName: string;
    mimetype: string;
  }> {
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: {
        task: {
          include: {
            team: {
              include: {
                members: true
              }
            }
          }
        }
      }
    });

    if (!attachment) {
      throw new Error('Attachment not found');
    }

    // Check access permissions
    const hasAccess = attachment.uploaderId === userId ||
                     attachment.task.creatorId === userId ||
                     attachment.task.assigneeId === userId ||
                     attachment.task.team?.members.some(member => member.userId === userId);

    if (!hasAccess) {
      throw new Error('Access denied to this attachment');
    }

    const filePath = path.join(__dirname, '../../uploads', attachment.filename);
    
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found on server');
    }

    return {
      filePath,
      originalName: attachment.originalName,
      mimetype: attachment.mimetype
    };
  }

  private formatAttachmentResponse(attachment: any): AttachmentResponse {
    return {
      id: attachment.id,
      originalName: attachment.originalName,
      filename: attachment.filename,
      mimetype: attachment.mimetype,
      size: attachment.size,
      uploadedAt: attachment.uploadedAt.toISOString(),
      uploader: attachment.uploader
    };
  }
}
