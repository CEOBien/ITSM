import { api } from './axios';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  orgUnitId: string | null;
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface MeResponse {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  orgUnit: { id: string; name: string; code: string } | null;
  roles: { id: string; code: string; name: string }[];
  permissions: string[];
}

export const authApi = {
  login: (payload: LoginPayload) =>
    api.post<{ success: boolean; data: AuthResponse }>('/auth/login', payload),

  refresh: (refreshToken: string) =>
    api.post<{ success: boolean; data: { accessToken: string } }>('/auth/refresh', { refreshToken }),

  me: () => api.get<{ success: boolean; data: MeResponse }>('/auth/me'),
};
