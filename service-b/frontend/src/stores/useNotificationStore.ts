import { create } from 'zustand';
import { apolloClient } from '@/lib/apollo-client';
import { gql } from '@apollo/client';

const GET_NOTIFICATIONS = gql`
  query GetNotifications($limit: Int) {
    notifications(limit: $limit) {
      notificationId
      userId
      type
      message
      link
      read
      timestamp
      createdAt
    }
  }
`;

const GET_UNREAD_NOTIFICATIONS = gql`
  query GetUnreadNotifications {
    unreadNotifications {
      notificationId
      userId
      type
      message
      link
      read
      timestamp
      createdAt
    }
  }
`;

const MARK_AS_READ = gql`
  mutation MarkAsRead($notificationId: String!) {
    markNotificationAsRead(notificationId: $notificationId) {
      notificationId
      read
    }
  }
`;

const MARK_ALL_AS_READ = gql`
  mutation MarkAllAsRead {
    markAllNotificationsAsRead
  }
`;

export interface Notification {
  notificationId: string;
  userId: string;
  type: string;
  message: string;
  link?: string;
  read: boolean;
  timestamp: string;
  createdAt: string;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  fetchNotifications: (limit?: number) => Promise<void>;
  fetchUnreadNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,

  fetchNotifications: async (limit = 50) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apolloClient.query({
        query: GET_NOTIFICATIONS,
        variables: { limit },
      });
      const unreadCount = data.notifications.filter((n: Notification) => !n.read).length;
      set({ notifications: data.notifications, unreadCount, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  fetchUnreadNotifications: async () => {
    try {
      const { data } = await apolloClient.query({
        query: GET_UNREAD_NOTIFICATIONS,
      });
      set({ unreadCount: data.unreadNotifications.length });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  markAsRead: async (notificationId: string) => {
    try {
      await apolloClient.mutate({
        mutation: MARK_AS_READ,
        variables: { notificationId },
      });
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.notificationId === notificationId ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  markAllAsRead: async () => {
    try {
      await apolloClient.mutate({
        mutation: MARK_ALL_AS_READ,
      });
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },
}));
