import { create } from 'zustand';
import type { User, AuthTokens } from '@/types';
import { api } from '@/lib/api';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    const response = await api.post<{ user: User; tokens: AuthTokens }>('/api/auth/login', {
      email,
      password,
    });
    localStorage.setItem('gecko_access_token', response.tokens.access_token);
    localStorage.setItem('gecko_refresh_token', response.tokens.refresh_token);
    set({
      user: response.user,
      tokens: response.tokens,
      isAuthenticated: true,
    });
  },

  register: async (username: string, email: string, password: string, displayName: string) => {
    const response = await api.post<{ user: User; tokens: AuthTokens }>('/api/auth/register', {
      username,
      email,
      password,
      display_name: displayName,
    });
    localStorage.setItem('gecko_access_token', response.tokens.access_token);
    localStorage.setItem('gecko_refresh_token', response.tokens.refresh_token);
    set({
      user: response.user,
      tokens: response.tokens,
      isAuthenticated: true,
    });
  },

  logout: () => {
    localStorage.removeItem('gecko_access_token');
    localStorage.removeItem('gecko_refresh_token');
    set({
      user: null,
      tokens: null,
      isAuthenticated: false,
    });
  },

  setUser: (user: User) => set({ user }),

  hydrate: async () => {
    const token = localStorage.getItem('gecko_access_token');
    if (!token) {
      set({ isLoading: false });
      return;
    }
    try {
      const user = await api.get<User>('/api/auth/me');
      const state = get();
      set({
        user,
        tokens: {
          access_token: token,
          refresh_token: localStorage.getItem('gecko_refresh_token') || '',
        },
        isAuthenticated: true,
        isLoading: false,
      });
      void state; // suppress unused warning
    } catch {
      localStorage.removeItem('gecko_access_token');
      localStorage.removeItem('gecko_refresh_token');
      set({ isLoading: false });
    }
  },
}));
