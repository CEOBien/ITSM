'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { incidentApi } from '@/lib/api/incidents';
import { getErrorMessage } from '@/lib/api/axios';
import { toast } from 'sonner';
import type { AssignIncidentDto, CreateIncidentDto, IncidentFilters, UpdateIncidentDto } from '@/types/incident';

/**
 * Query key factory — dam bao cache invalidation nhat quan
 */
export const incidentKeys = {
  all: () => ['incidents'] as const,
  lists: () => [...incidentKeys.all(), 'list'] as const,
  list: (f: IncidentFilters) => [...incidentKeys.lists(), f] as const,
  detail: (id: string) => [...incidentKeys.all(), 'detail', id] as const,
  audit: (id: string) => [...incidentKeys.all(), 'audit', id] as const,
  actions: (id: string) => [...incidentKeys.all(), 'actions', id] as const,
};

export function useIncidents(filters: IncidentFilters) {
  return useQuery({
    queryKey: incidentKeys.list(filters),
    queryFn: () => incidentApi.list(filters).then((r) => r.data),
  });
}

export function useIncident(id: string) {
  return useQuery({
    queryKey: incidentKeys.detail(id),
    queryFn: () => incidentApi.get(id).then((r) => r.data.data),
    enabled: !!id,
  });
}

export function useCreateIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateIncidentDto) => incidentApi.create(dto).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      toast.success('Tao incident thanh cong');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useUpdateIncident(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateIncidentDto) => incidentApi.update(id, dto).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      toast.success('Cap nhat thanh cong');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useAssignIncident(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: AssignIncidentDto) => incidentApi.assign(id, dto).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      toast.success('Phan cong thanh cong');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useTakeIncident(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (note?: string) =>
      incidentApi.take(id, note).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      void qc.invalidateQueries({ queryKey: incidentKeys.audit(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.actions(id) });
      toast.success('Đã tiếp nhận xử lý');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useTransferGroup(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, note }: { groupId: string; note?: string }) =>
      incidentApi.transferGroup(id, groupId, note).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      void qc.invalidateQueries({ queryKey: incidentKeys.audit(id) });
      toast.success('Đã chuyển nhóm xử lý');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useTransitionIncident(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ toStatus, note }: { toStatus: string; note?: string }) =>
      incidentApi.transition(id, toStatus, note).then((r) => r.data.data),
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      void qc.invalidateQueries({ queryKey: incidentKeys.audit(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.actions(id) });
      toast.success(`Chuyển trạng thái: ${data?.status}`);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useResolveIncident(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (resolutionNote: string) => incidentApi.resolve(id, resolutionNote).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.lists() });
      void qc.invalidateQueries({ queryKey: incidentKeys.audit(id) });
      void qc.invalidateQueries({ queryKey: incidentKeys.actions(id) });
      toast.success('Đã giải quyết sự cố');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useAddIncidentComment(incidentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ content, isInternal }: { content: string; isInternal?: boolean }) =>
      incidentApi.addComment(incidentId, content, isInternal),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      void qc.invalidateQueries({ queryKey: incidentKeys.audit(incidentId) });
      toast.success('Đã thêm bình luận');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useUploadAttachment(incidentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => incidentApi.uploadAttachment(incidentId, file),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      toast.success('Đã tải lên file đính kèm');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useDeleteAttachment(incidentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: string) => incidentApi.deleteAttachment(incidentId, attachmentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      toast.success('Đã xóa file đính kèm');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useIncidentAuditLog(id: string) {
  return useQuery({
    queryKey: incidentKeys.audit(id),
    queryFn: () =>
      incidentApi.getAuditLog(id).then((r) => {
        const body = r.data as { data?: unknown[] } | unknown[];
        return (Array.isArray(body) ? body : (body as { data?: unknown[] }).data ?? []) as AuditLogRecord[];
      }),
    enabled: !!id,
  });
}

type AuditLogRecord = {
  id?: string; action?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  note?: string | null;
  actor?: { fullName?: string } | null;
  createdAt?: string;
};

/**
 * Lay danh sach action kha dung tai trang thai hien tai.
 * Tu dong refetch khi incident detail thay doi (staleTime ngan).
 */
export function useAvailableActions(id: string) {
  return useQuery({
    queryKey: incidentKeys.actions(id),
    queryFn: () => incidentApi.getAvailableActions(id),
    enabled: !!id,
    staleTime: 0, // luon lay moi sau moi transition
  });
}
