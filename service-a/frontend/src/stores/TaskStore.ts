import { makeAutoObservable, runInAction } from 'mobx';
import axios from 'axios';
import type { RootStore } from './RootStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export interface Task {
  id: number;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  project_id: number;
  created_by: string;
  estimated_hours?: number;
  due_date?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TaskStats {
  total: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
  completed_this_week: number;
  overdue: number;
}

export class TaskStore {
  rootStore: RootStore;
  tasks: Task[] = [];
  currentTask: Task | null = null;
  stats: TaskStats | null = null;
  isLoading = false;
  error: string | null = null;
  total = 0;
  page = 1;
  pageSize = 20;

  constructor(rootStore: RootStore) {
    makeAutoObservable(this);
    this.rootStore = rootStore;
  }

  async fetchTasks(filters?: {
    project_id?: number;
    status?: string;
    priority?: string;
    search?: string;
  }) {
    this.isLoading = true;
    this.error = null;

    try {
      const params = {
        page: this.page,
        page_size: this.pageSize,
        ...filters,
      };

      const response = await axios.get(`${API_URL}/tasks`, {
        params,
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.tasks = response.data.items;
        this.total = response.data.total;
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to fetch tasks';
        this.isLoading = false;
      });
    }
  }

  async fetchTask(id: number) {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await axios.get(`${API_URL}/tasks/${id}`, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.currentTask = response.data;
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to fetch task';
        this.isLoading = false;
      });
    }
  }

  async fetchStats(projectId?: number) {
    try {
      const params = projectId ? { project_id: projectId } : {};
      const response = await axios.get(`${API_URL}/tasks/stats`, {
        params,
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.stats = response.data;
      });
    } catch (error: any) {
      console.error('Failed to fetch task stats:', error);
    }
  }

  async createTask(data: Partial<Task>) {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await axios.post(`${API_URL}/tasks`, data, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.tasks.unshift(response.data);
        this.isLoading = false;
      });

      return { success: true, data: response.data };
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to create task';
        this.isLoading = false;
      });
      return { success: false, error: this.error };
    }
  }

  async updateTask(id: number, data: Partial<Task>) {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await axios.put(`${API_URL}/tasks/${id}`, data, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        const index = this.tasks.findIndex((t) => t.id === id);
        if (index !== -1) {
          this.tasks[index] = response.data;
        }
        if (this.currentTask?.id === id) {
          this.currentTask = response.data;
        }
        this.isLoading = false;
      });

      return { success: true, data: response.data };
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to update task';
        this.isLoading = false;
      });
      return { success: false, error: this.error };
    }
  }

  async deleteTask(id: number) {
    this.isLoading = true;
    this.error = null;

    try {
      await axios.delete(`${API_URL}/tasks/${id}`, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.tasks = this.tasks.filter((t) => t.id !== id);
        if (this.currentTask?.id === id) {
          this.currentTask = null;
        }
        this.isLoading = false;
      });

      return { success: true };
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to delete task';
        this.isLoading = false;
      });
      return { success: false, error: this.error };
    }
  }

  setPage(page: number) {
    this.page = page;
  }
}
