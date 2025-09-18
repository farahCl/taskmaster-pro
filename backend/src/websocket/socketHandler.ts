import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyToken } from '../utils/jwt';

export class SocketHandler {
  private io: SocketIOServer;
  private connectedUsers: Map<string, string> = new Map(); // userId -> socketId

  constructor(io: SocketIOServer) {
    this.io = io;
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`Socket connected: ${socket.id}`);

      // Authenticate user
      socket.on('authenticate', (token: string) => {
        try {
          const decoded = verifyToken(token);
          socket.join(`user_${decoded.userId}`);
          this.connectedUsers.set(decoded.userId, socket.id);
          socket.emit('authenticated', { success: true });
          console.log(`User ${decoded.userId} authenticated`);
        } catch (_error) {
          socket.emit('authenticated', { success: false, error: 'Invalid token' });
        }
      });

      // Handle typing indicators for real-time collaboration
      socket.on('typing_start', (data: { taskId: string; userName: string }) => {
        socket.to(`task_${data.taskId}`).emit('user_typing', {
          userName: data.userName,
          isTyping: true
        });
      });

      socket.on('typing_stop', (data: { taskId: string; userName: string }) => {
        socket.to(`task_${data.taskId}`).emit('user_typing', {
          userName: data.userName,
          isTyping: false
        });
      });

      // Join task rooms for real-time updates
      socket.on('join_task', (taskId: string) => {
        socket.join(`task_${taskId}`);
      });

      socket.on('leave_task', (taskId: string) => {
        socket.leave(`task_${taskId}`);
      });

      socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);
        // Remove user from connected users
        for (const [userId, socketId] of this.connectedUsers.entries()) {
          if (socketId === socket.id) {
            this.connectedUsers.delete(userId);
            break;
          }
        }
      });
    });
  }

  broadcastTaskUpdate(taskId: string, update: any): void {
    this.io.to(`task_${taskId}`).emit('task_updated', update);
  }

  getConnectedUsers(): string[] {
    return Array.from(this.connectedUsers.keys());
  }
}
