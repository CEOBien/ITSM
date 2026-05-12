import { api } from './axios';

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actor: { id: string; fullName: string; email: string } | null;
  note: string | null;
  oldValue: unknown;
  newValue: unknown;
  createdAt: string;
}

export interface AuditLogFilter {
  entityType?: string;
  entityId?: string;
  actorId?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedAuditLog {
  data: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const auditLogApi = {
  findAll: (filter: AuditLogFilter = {}) =>
    api
      .get<{ data: PaginatedAuditLog }>('/audit-logs', { params: filter })
      .then((r) => r.data.data),

  /**
   * Tai ve file export — tra ve blob URL de trigger download
   */
  downloadExport: async (
    filter: AuditLogFilter & { format?: 'csv' | 'xlsx' },
  ): Promise<void> => {
    const format = filter.format ?? 'csv';
    const response = await api.get('/audit-logs/export', {
      params: { ...filter, format },
      responseType: 'blob',
    });

    const ext = format === 'xlsx' ? 'xlsx' : 'csv';
    const date = new Date().toISOString().slice(0, 10);
    const filename = `audit-log-${date}.${ext}`;

    const url = URL.createObjectURL(response.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};
