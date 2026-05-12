'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { changeApi } from '@/lib/api/changes';
import { getErrorMessage } from '@/lib/api/axios';
import { toast } from 'sonner';
import type { ChangeFilters, CreateChangeDto } from '@/types/change';

export const changeKeys = {
  all: () => ['changes'] as const,
  lists: () => [...changeKeys.all(), 'list'] as const,
  list: (f: ChangeFilters) => [...changeKeys.lists(), f] as const,
  detail: (id: string) => [...changeKeys.all(), 'detail', id] as const,
  actions: (id: string) => [...changeKeys.all(), 'actions', id] as const,
  calendar: (from: string, to: string) => [...changeKeys.all(), 'calendar', from, to] as const,
};

export function useChanges(filters: ChangeFilters) {
  return useQuery({
    queryKey: changeKeys.list(filters),
    queryFn: () => changeApi.list(filters).then((r) => r.data),
  });
}

export function useChange(id: string) {
  return useQuery({
    queryKey: changeKeys.detail(id),
    queryFn: () => changeApi.get(id).then((r) => r.data.data),
    enabled: !!id,
  });
}

export function useCreateChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateChangeDto) => changeApi.create(dto).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.lists() });
      toast.success('Tao Change Request thanh cong');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useSubmitChange(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => changeApi.submit(id).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: changeKeys.lists() });
      void qc.invalidateQueries({ queryKey: changeKeys.actions(id) });
      void qc.invalidateQueries({ queryKey: [...changeKeys.detail(id), 'audit'] });
      toast.success('Đã gửi CR để phê duyệt');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useVoteChange(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ vote, comment }: { vote: 'APPROVE' | 'REJECT'; comment?: string }) =>
      changeApi.vote(id, vote, comment).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: changeKeys.lists() });
      void qc.invalidateQueries({ queryKey: changeKeys.actions(id) });
      void qc.invalidateQueries({ queryKey: [...changeKeys.detail(id), 'audit'] });
      toast.success('Đã bỏ phiếu thành công');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useScheduleChange(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ scheduledAt, note }: { scheduledAt: string; note?: string }) =>
      changeApi.schedule(id, scheduledAt, note).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.detail(id) });
      toast.success('Da len lich trien khai');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useImplementChange(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => changeApi.implement(id).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: changeKeys.actions(id) });
      void qc.invalidateQueries({ queryKey: [...changeKeys.detail(id), 'audit'] });
      toast.success('Bắt đầu triển khai');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useCompleteChange(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (note?: string) => changeApi.complete(id, note).then((r) => r.data.data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: changeKeys.lists() });
      void qc.invalidateQueries({ queryKey: changeKeys.actions(id) });
      void qc.invalidateQueries({ queryKey: [...changeKeys.detail(id), 'audit'] });
      toast.success('Hoàn thành Change Request');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useAddChangeComment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => changeApi.addComment(id, content),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: changeKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: [...changeKeys.detail(id), 'audit'] });
      toast.success('Đã thêm bình luận');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useChangeAuditLog(id: string) {
  return useQuery({
    queryKey: [...changeKeys.detail(id), 'audit'],
    queryFn: () =>
      changeApi.getAuditLog(id).then((r) => {
        const body = r.data as { data?: unknown[] } | unknown[];
        return (Array.isArray(body) ? body : (body as { data?: unknown[] }).data ?? []) as ChangeAuditLog[];
      }),
    enabled: !!id,
  });
}

export function useChangeAvailableActions(id: string) {
  return useQuery({
    queryKey: changeKeys.actions(id),
    queryFn: () => changeApi.getAvailableActions(id),
    enabled: !!id,
    staleTime: 0,
  });
}

type ChangeAuditLog = {
  id?: string; action?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  note?: string | null;
  actor?: { fullName?: string } | null;
  createdAt?: string;
};

export function useChangeCalendar(from: string, to: string) {
  return useQuery({
    queryKey: changeKeys.calendar(from, to),
    queryFn: () => changeApi.getCalendar(from, to),
    enabled: !!from && !!to,
  });
}
