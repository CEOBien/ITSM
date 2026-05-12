import { api } from './axios';
import type { PaginatedResponse, ApiResponse } from '@/types/common';
import type { Incident, CreateIncidentDto, UpdateIncidentDto, AssignIncidentDto, IncidentFilters } from '@/types/incident';

export interface AvailableAction {
  type: 'TRANSITION' | 'TAKE' | 'TRANSFER';
  toStatus?: string;
  label: string;
}

export const incidentApi = {
  list: (filters: IncidentFilters) =>
    api.get<PaginatedResponse<Incident>>('/incidents', { params: filters }),

  get: (id: string) =>
    api.get<ApiResponse<Incident>>(`/incidents/${id}`),

  create: (dto: CreateIncidentDto) =>
    api.post<ApiResponse<Incident>>('/incidents', dto),

  update: (id: string, dto: UpdateIncidentDto) =>
    api.patch<ApiResponse<Incident>>(`/incidents/${id}`, dto),

  assign: (id: string, dto: AssignIncidentDto) =>
    api.patch<ApiResponse<Incident>>(`/incidents/${id}/assign`, dto),

  transition: (id: string, toStatus: string, note?: string) =>
    api.post<ApiResponse<Incident>>(`/incidents/${id}/transition`, { toStatus, note }),

  resolve: (id: string, resolutionNote: string) =>
    api.post<ApiResponse<Incident>>(`/incidents/${id}/resolve`, { resolutionNote }),

  take: (id: string, note?: string) =>
    api.post(`/incidents/${id}/take`, { note }),

  transferGroup: (id: string, groupId: string, note?: string) =>
    api.post(`/incidents/${id}/transfer`, { groupId, note }),

  addComment: (id: string, content: string, isInternal?: boolean) =>
    api.post(`/incidents/${id}/comments`, { content, isInternal }),

  /** Backend wrap { success, data } — can unwrap o day */
  getAvailableActions: (id: string) =>
    api
      .get<ApiResponse<AvailableAction[]>>(`/incidents/${id}/available-actions`)
      .then((r) => r.data.data),

  getAuditLog: (id: string) =>
    api.get(`/incidents/${id}/audit`),

  uploadAttachment: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    // Khong set Content-Type — axios tu them boundary cho multipart
    return api.post(`/incidents/${id}/attachments`, form);
  },

  deleteAttachment: (id: string, attachmentId: string) =>
    api.delete(`/incidents/${id}/attachments/${attachmentId}`),

  /** Tai file dinh kem — response la binary, khong phai JSON wrap */
  downloadAttachment: async (id: string, attachmentId: string, fileName: string) => {
    const res = await api.get<Blob>(`/incidents/${id}/attachments/${attachmentId}`, {
      responseType: 'blob',
    });
    const blob = res.data;
    const ct = (res.headers['content-type'] ?? '').toLowerCase();
    if (ct.includes('application/json') || blob.type.includes('application/json')) {
      const text = await blob.text();
      try {
        const j = JSON.parse(text) as { error?: { message?: string } };
        throw new Error(j.error?.message ?? 'Tải file thất bại');
      } catch (e) {
        if (e instanceof SyntaxError) {
          throw new Error('Tải file thất bại');
        }
        throw e;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  },
};
