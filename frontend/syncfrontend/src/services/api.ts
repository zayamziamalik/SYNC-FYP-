/**
 * API Service
 *
 * Axios instance with interceptors for authentication and error handling
 */

import axios from 'axios';

// Base URL for API
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

type ApiEnvelope<T = unknown> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: string | null;
};

const isApiEnvelope = (payload: unknown): payload is ApiEnvelope => {
  return Boolean(
    payload &&
      typeof payload === 'object' &&
      'success' in payload &&
      'data' in payload
  );
};

// Request interceptor - site admin API uses a separate JWT; all other routes use app user JWT
api.interceptors.request.use(
  (config) => {
    if (!config.headers) return config;
    const url = config.url || '';
    const isSiteAdmin = url.includes('/site-admin/');
    const isSiteAdminLogin = url.includes('/site-admin/auth/login');
    if (isSiteAdmin && !isSiteAdminLogin) {
      const t = localStorage.getItem('site_admin_token');
      if (t) {
        config.headers.Authorization = `Bearer ${t}`;
      }
    } else if (!isSiteAdmin) {
      const token = localStorage.getItem('access_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle token refresh
api.interceptors.response.use(
  (response) => {
    // Normalize backend envelope { success, message, data, error } to raw data,
    // so existing service callers can keep using response.data directly.
    if (isApiEnvelope(response.data)) {
      response.data = response.data.data;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const reqUrl = originalRequest?.url || '';

    // Site admin token invalid — go to admin login (do not run app JWT refresh)
    if (
      error.response?.status === 401 &&
      reqUrl.includes('site-admin') &&
      !reqUrl.includes('auth/login')
    ) {
      localStorage.removeItem('site_admin_token');
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
        window.location.href = '/admin/login';
      }
      return Promise.reject(error);
    }

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        // Try to refresh the token
        const response = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
          refresh: refreshToken,
        });

        const { access } = response.data;
        localStorage.setItem('access_token', access);

        // Retry the original request with new token
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed - logout user
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// Helper function to handle API errors
export const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.response?.data?.detail) {
      return error.response.data.detail;
    }
    if (error.response?.data?.error) {
      return error.response.data.error;
    }
    if (error.response?.data) {
      // Handle validation errors
      const errors = error.response.data;
      if (typeof errors === 'object') {
        const firstError = Object.values(errors)[0];
        if (Array.isArray(firstError)) {
          return firstError[0];
        }
        return String(firstError);
      }
    }
    if (error.message) {
      return error.message;
    }
  }
  return 'An unexpected error occurred';
};

