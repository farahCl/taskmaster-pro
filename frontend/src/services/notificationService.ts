import api from './api';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

class NotificationService {
  async getNotifications(unreadOnly: boolean = false): Promise<Notification[]> {
    const response = await api.get(`/notifications${unreadOnly ? '?unread=true' : ''}`);
    return response.data.data;
  }

  async markAsRead(notificationId: string): Promise<void> {
    await api.put(`/notifications/${notificationId}/read`);
  }

  async markAllAsRead(): Promise<void> {
    await api.put('/notifications/read-all');
  }
}

const notificationService = new NotificationService();
export default notificationService;