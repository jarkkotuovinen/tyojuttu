import { makeAutoObservable, runInAction } from 'mobx';
import axios from 'axios';
import type { RootStore } from './RootStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export interface Project {
  id: number;
  name: string;
  description?: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'archived';
  owner_id: string;
  start_date?: string;
  end_date?: string;
  created_at: string;
  updated_at: string;
}

export class ProjectStore {
  rootStore: RootStore;
  projects: Project[] = [];
  currentProject: Project | null = null;
  isLoading = false;
  error: string | null = null;
  total = 0;
  page = 1;
  pageSize = 20;

  constructor(rootStore: RootStore) {
    makeAutoObservable(this);
    this.rootStore = rootStore;
  }

  async fetchProjects(filters?: { status?: string; search?: string }) {
    this.isLoading = true;
    this.error = null;

    try {
      const params = {
        page: this.page,
        page_size: this.pageSize,
        ...filters,
      };

      const response = await axios.get(`${API_URL}/projects`, {
        params,
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.projects = response.data.items;
        this.total = response.data.total;
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to fetch projects';
        this.isLoading = false;
      });
    }
  }

  async fetchProject(id: number) {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await axios.get(`${API_URL}/projects/${id}`, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.currentProject = response.data;
        this.isLoading = false;
      });
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to fetch project';
        this.isLoading = false;
      });
    }
  }

  async createProject(data: Partial<Project>) {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await axios.post(`${API_URL}/projects`, data, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.projects.unshift(response.data);
        this.isLoading = false;
      });

      return { success: true, data: response.data };
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to create project';
        this.isLoading = false;
      });
      return { success: false, error: this.error };
    }
  }

  async updateProject(id: number, data: Partial<Project>) {
    this.isLoading = true;
    this.error = null;

    try {
      const response = await axios.put(`${API_URL}/projects/${id}`, data, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        const index = this.projects.findIndex((p) => p.id === id);
        if (index !== -1) {
          this.projects[index] = response.data;
        }
        if (this.currentProject?.id === id) {
          this.currentProject = response.data;
        }
        this.isLoading = false;
      });

      return { success: true, data: response.data };
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to update project';
        this.isLoading = false;
      });
      return { success: false, error: this.error };
    }
  }

  async deleteProject(id: number) {
    this.isLoading = true;
    this.error = null;

    try {
      await axios.delete(`${API_URL}/projects/${id}`, {
        headers: this.rootStore.authStore.getAuthHeaders(),
      });

      runInAction(() => {
        this.projects = this.projects.filter((p) => p.id !== id);
        if (this.currentProject?.id === id) {
          this.currentProject = null;
        }
        this.isLoading = false;
      });

      return { success: true };
    } catch (error: any) {
      runInAction(() => {
        this.error = error.response?.data?.detail || 'Failed to delete project';
        this.isLoading = false;
      });
      return { success: false, error: this.error };
    }
  }

  setPage(page: number) {
    this.page = page;
  }
}
