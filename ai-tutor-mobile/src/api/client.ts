import { Platform } from 'react-native';
import axios from 'axios';
import { useStore } from '../store/useStore';

const getBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  
  if (__DEV__) {
    // For Web, localhost is standard. For mobile, use your machine's IP.
    const localIp = 'localhost'; 
    if (Platform.OS === 'android') {
      // Android emulator often needs 10.0.2.2 or the actual machine IP
      return 'http://10.0.2.2:8000';
    }
    return `http://${localIp}:8000`;
  }
  return 'https://your-production-url.com'; // Fallback
};

const BASE_URL = getBaseUrl();

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor to remove trailing slashes
apiClient.interceptors.request.use((config) => {
  if (config.url && config.url.endsWith('/') && config.url.length > 1) {
    config.url = config.url.slice(0, -1);
  }
  return config;
});

// Response Interceptor for Global Error Handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized (e.g., expired token)
    if (error.response?.status === 401 && !originalRequest._retry) {
      console.warn('Unauthorized request. Logging out...');
      // Accessing store outside of React component
      const { logout } = useStore.getState();
      await logout();
    }

    // Handle 429 Too Many Requests
    if (error.response?.status === 429) {
      console.error('Rate limit exceeded');
    }

    return Promise.reject(error);
  }
);

export default apiClient;
