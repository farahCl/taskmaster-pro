import io from 'socket.io-client';
import type { Socket } from 'socket.io-client';

class SocketService {
  private socket: typeof Socket | null = null;
  private token: string | null = null;

  connect(token: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.token = token;
      this.socket = io('http://localhost:3001', {
        transports: ['websocket']
      });

      this.socket.on('connect', () => {
        console.log('Socket connected');
        this.socket?.emit('authenticate', token);
      });

      this.socket.on('authenticated', (data: { success: boolean }) => {
        if (data.success) {
          console.log('Socket authenticated');
          resolve(true);
        } else {
          console.error('Socket authentication failed');
          resolve(false);
        }
      });

      this.socket.on('disconnect', () => {
        console.log('Socket disconnected');
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onNotification(callback: (notification: any) => void): void {
    this.socket?.on('notification', callback);
  }

  onTaskUpdate(callback: (update: any) => void): void {
    this.socket?.on('task_updated', callback);
  }

  joinTask(taskId: string): void {
    this.socket?.emit('join_task', taskId);
  }

  leaveTask(taskId: string): void {
    this.socket?.emit('leave_task', taskId);
  }

  emitTyping(taskId: string, userName: string, isTyping: boolean): void {
    if (isTyping) {
      this.socket?.emit('typing_start', { taskId, userName });
    } else {
      this.socket?.emit('typing_stop', { taskId, userName });
    }
  }

  onUserTyping(callback: (data: { userName: string; isTyping: boolean }) => void): void {
    this.socket?.on('user_typing', callback);
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

const socketService = new SocketService();
export default socketService;