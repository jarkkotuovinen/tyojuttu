import { create } from 'zustand';
import { apolloClient } from '@/lib/apollo-client';
import { gql } from '@apollo/client';

const GET_ACTIVITIES = gql`
  query GetActivities($limit: Int) {
    activities(limit: $limit) {
      activityId
      userId
      timestamp
      activityType
      projectId
      taskId
      description
      metadata
      createdAt
    }
  }
`;

const GET_ACTIVITIES_BY_PROJECT = gql`
  query GetActivitiesByProject($projectId: String!, $limit: Int) {
    activitiesByProject(projectId: $projectId, limit: $limit) {
      activityId
      userId
      timestamp
      activityType
      projectId
      taskId
      description
      metadata
      createdAt
    }
  }
`;

const CREATE_ACTIVITY = gql`
  mutation CreateActivity($input: CreateActivityInput!) {
    createActivity(input: $input) {
      activityId
      userId
      timestamp
      activityType
      projectId
      taskId
      description
      createdAt
    }
  }
`;

export interface Activity {
  activityId: string;
  userId: string;
  timestamp: string;
  activityType: string;
  projectId: string;
  taskId?: string;
  description?: string;
  metadata?: string;
  createdAt: string;
}

interface ActivityState {
  activities: Activity[];
  isLoading: boolean;
  error: string | null;
  fetchActivities: (limit?: number) => Promise<void>;
  fetchActivitiesByProject: (projectId: string, limit?: number) => Promise<void>;
  createActivity: (input: Partial<Activity>) => Promise<void>;
}

export const useActivityStore = create<ActivityState>((set) => ({
  activities: [],
  isLoading: false,
  error: null,

  fetchActivities: async (limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apolloClient.query({
        query: GET_ACTIVITIES,
        variables: { limit },
      });
      set({ activities: data.activities, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  fetchActivitiesByProject: async (projectId: string, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apolloClient.query({
        query: GET_ACTIVITIES_BY_PROJECT,
        variables: { projectId, limit },
      });
      set({ activities: data.activitiesByProject, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  createActivity: async (input: Partial<Activity>) => {
    try {
      const { data } = await apolloClient.mutate({
        mutation: CREATE_ACTIVITY,
        variables: { input },
      });
      set((state) => ({
        activities: [data.createActivity, ...state.activities],
      }));
    } catch (error: any) {
      set({ error: error.message });
    }
  },
}));
