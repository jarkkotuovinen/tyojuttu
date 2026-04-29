import { makeAutoObservable, runInAction } from 'mobx';
import { Amplify } from 'aws-amplify';
import { signIn, signOut, getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import type { RootStore } from './RootStore';

// Configure Amplify
Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID || '',
      userPoolClientId: process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID || '',
    },
  },
});

export interface User {
  userId: string;
  username: string;
  email?: string;
  groups?: string[];
}

export class AuthStore {
  rootStore: RootStore;
  user: User | null = null;
  isAuthenticated = false;
  isLoading = true;
  accessToken: string | null = null;

  constructor(rootStore: RootStore) {
    makeAutoObservable(this);
    this.rootStore = rootStore;
    this.checkAuth();
  }

  async checkAuth() {
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();
      const accessToken = session.tokens?.accessToken?.toString() || null;

      runInAction(() => {
        this.user = {
          userId: user.userId,
          username: user.username,
        };
        this.accessToken = accessToken;
        this.isAuthenticated = true;
        this.isLoading = false;
      });
    } catch (error) {
      runInAction(() => {
        this.user = null;
        this.accessToken = null;
        this.isAuthenticated = false;
        this.isLoading = false;
      });
    }
  }

  async login(username: string, password: string) {
    try {
      await signIn({ username, password });
      await this.checkAuth();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async logout() {
    try {
      await signOut();
      runInAction(() => {
        this.user = null;
        this.accessToken = null;
        this.isAuthenticated = false;
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  getAuthHeaders() {
    if (!this.accessToken) {
      return {};
    }
    return {
      Authorization: `Bearer ${this.accessToken}`,
    };
  }
}
