import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/client';

interface User {
  id: string;
  email: string;
  full_name?: string;
  phone_number?: string;
  age?: number;
  plan?: string;
  is_admin?: boolean;
  is_super_admin?: boolean;
  preferred_subject?: string;
  tutor_behavior?: string;
  usage_count?: number;
  usage_limit?: number;
}

interface AppState {
  token: string | null;
  user: User | null;
  usageCount: number;
  usageLimit: number;
  isLoading: boolean;
  setToken: (token: string | null) => Promise<void>;
  setUser: (user: User | null) => void;
  updateUser: (updates: Partial<User>) => void;
  setUsage: (count: number, limit: number) => void;
  incrementUsage: () => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const TOKEN_KEY = 'user_token';

export const useStore = create<AppState>((set, get) => ({
  token: null,
  user: null,
  usageCount: 0,
  usageLimit: 10,
  isLoading: true,
  
  setToken: async (token) => {
    set({ token });
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
      delete apiClient.defaults.headers.common['Authorization'];
    }
  },

  setUser: (user) => {
    if (user) {
      const isUnlimited = user.is_admin || user.plan === 'pro';
      set({ 
        user, 
        usageCount: isUnlimited ? 0 : (user.usage_count ?? 0), 
        usageLimit: isUnlimited ? 999999 : (user.usage_limit ?? 10) 
      });
    } else {
      set({ user, usageCount: 0, usageLimit: 10 });
    }
  },

  updateUser: (updates) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null
    }));
  },
  
  setUsage: (count, limit) => set({ usageCount: count, usageLimit: limit }),
  
  incrementUsage: () => set((state) => ({ usageCount: state.usageCount + 1 })),

  logout: async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    delete apiClient.defaults.headers.common['Authorization'];
    set({ token: null, user: null, usageCount: 0 });
  },

  checkAuth: async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (token) {
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const response = await apiClient.get('/profile');
        const user = response.data;
        const isUnlimited = user.is_admin || user.plan === 'pro';
        
        set({ 
          token, 
          user, 
          isLoading: false,
          usageCount: isUnlimited ? 0 : user.usage_count,
          usageLimit: isUnlimited ? 999999 : user.usage_limit
        });
      } else {
        set({ token: null, user: null, isLoading: false });
      }
    } catch (error) {
      console.log('Auth check error (normal if first time):', error);
      set({ token: null, user: null, isLoading: false });
    }
  },
}));
