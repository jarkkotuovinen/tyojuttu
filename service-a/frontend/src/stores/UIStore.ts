import { makeAutoObservable } from 'mobx';
import type { RootStore } from './RootStore';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

export class UIStore {
  rootStore: RootStore;
  toasts: Toast[] = [];
  sidebarOpen = true;
  modalOpen: string | null = null;

  constructor(rootStore: RootStore) {
    makeAutoObservable(this);
    this.rootStore = rootStore;
  }

  showToast(type: ToastType, message: string, duration = 5000) {
    const id = Math.random().toString(36).substring(7);
    this.toasts.push({ id, type, message, duration });

    if (duration > 0) {
      setTimeout(() => {
        this.removeToast(id);
      }, duration);
    }
  }

  removeToast(id: string) {
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
  }

  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
  }

  openModal(modalId: string) {
    this.modalOpen = modalId;
  }

  closeModal() {
    this.modalOpen = null;
  }
}
