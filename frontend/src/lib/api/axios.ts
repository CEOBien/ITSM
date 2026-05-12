import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

/**
 * axios instance da cau hinh san baseURL va auto-inject JWT token
 */
export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
});

// Request interceptor — gan access token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  // Mac dinh Content-Type: application/json — neu giu khi gui FormData thi axios
  // stringify FormData thanh JSON, server khong parse multipart => file undefined
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type');
  }
  return config;
});

// Response interceptor — xu ly loi 401 -> refresh token
api.interceptors.response.use(
  (response) => response,
  async (error: import('axios').AxiosError) => {
    const originalRequest = error.config as import('axios').InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) throw new Error('No refresh token');

        const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        const newToken = (res.data as { data?: { accessToken?: string }; accessToken?: string })?.data?.accessToken ?? '';

        localStorage.setItem('access_token', newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  },
);

/**
 * Lay error message tu response
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as {
      error?: { message?: string; details?: unknown[] };
      message?: string;
    };
    const base = data?.error?.message ?? data?.message ?? error.message ?? 'Có lỗi xảy ra';
    const details = data?.error?.details;
    if (Array.isArray(details) && details.length > 0) {
      const detailText = details.map((d) => String(d)).filter(Boolean).join('; ');
      if (detailText) return `${base} — ${detailText}`;
    }
    return base;
  }
  if (error instanceof Error) return error.message;
  return 'Co loi xay ra';
}
