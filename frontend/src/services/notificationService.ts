import { api } from './api';

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER';
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  notifications: NotificationItem[];
  total_count: number;
  unread_count: number;
}

export interface BroadcastNotificationPayload {
  user_id?: number;
  title: string;
  message: string;
  type?: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER';
}

export const notificationService = {
  getNotifications: async (): Promise<NotificationListResponse> => {
    const response = await api.get('/notifications');
    return response.data;
  },

  markAsRead: async (id: number): Promise<NotificationItem> => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.post('/notifications/read-all');
    return response.data;
  },

  broadcastNotification: async (payload: BroadcastNotificationPayload) => {
    const response = await api.post('/notifications', payload);
    return response.data;
  }
};
