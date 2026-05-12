import { api } from './axios';
import type { PaginatedResponse, ApiResponse } from '@/types/common';
import type { Change, CreateChangeDto, ChangeFilters } from '@/types/change';

export interface ChangeAvailableAction {
  toStatus?: string;
  label?: string;
}

export const changeApi = {
  list: (filters: ChangeFilters) =>
    api.get<PaginatedResponse<Change>>('/changes', { params: filters }),

  get: (id: string) =>
    api.get<ApiResponse<Change>>(`/changes/${id}`),

  create: (dto: CreateChangeDto) =>
    api.post<ApiResponse<Change>>('/changes', dto),

  update: (id: string, dto: Partial<CreateChangeDto>) =>
    api.patch<ApiResponse<Change>>(`/changes/${id}`, dto),

  submit: (id: string) =>
    api.post<ApiResponse<Change>>(`/changes/${id}/submit`),

  vote: (id: string, vote: 'APPROVE' | 'REJECT', comment?: string) =>
    api.post<ApiResponse<Change>>(`/changes/${id}/vote`, { vote, comment }),

  schedule: (id: string, scheduledAt: string, note?: string) =>
    api.post<ApiResponse<Change>>(`/changes/${id}/schedule`, { scheduledAt, note }),

  implement: (id: string) =>
    api.post<ApiResponse<Change>>(`/changes/${id}/implement`),

  complete: (id: string, note?: string) =>
    api.post<ApiResponse<Change>>(`/changes/${id}/complete`, { note }),

  addComment: (id: string, content: string) =>
    api.post(`/changes/${id}/comments`, { content }),

  getCalendar: (from: string, to: string) =>
    api.get(`/changes/calendar`, { params: { from, to } }),

  getAuditLog: (id: string) =>
    api.get(`/changes/${id}/audit`),

  getAvailableActions: (id: string) =>
    api
      .get<ApiResponse<ChangeAvailableAction[]>>(`/changes/${id}/available-actions`)
      .then((r) => r.data.data),
};
