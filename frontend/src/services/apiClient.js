import axios from 'axios';
import { useAuthStore } from '../store/useAuth';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
  timeout: 10000
});

// Attach access token to every request
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401 — attempt token refresh, then retry original request
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    
    // Check if error status is 401 and it is not a retry yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Don't refresh if it's the login or refresh endpoint itself failing
      if (originalRequest.url.includes('/auth/login') || originalRequest.url.includes('/auth/refresh')) {
        return Promise.reject(error);
      }
      
      originalRequest._retry = true;
      
      try {
        const { refreshToken } = useAuthStore.getState();
        if (!refreshToken) {
          useAuthStore.setState({ user: null, accessToken: null, refreshToken: null });
          return Promise.reject(error);
        }
        
        const response = await axios.post(`${apiClient.defaults.baseURL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data.data;
        
        useAuthStore.setState({ 
          accessToken, 
          ...(newRefreshToken && { refreshToken: newRefreshToken }) 
        });
        
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Clear auth store and force logout if refresh token is invalid
        useAuthStore.setState({ user: null, accessToken: null, refreshToken: null });
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
