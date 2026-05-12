'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useChanges } from '@/hooks/useChanges';
import { usePermission } from '@/hooks/usePermission';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Plus, Search, RefreshCw, GitPullRequest,
  ChevronLeft, ChevronRight, X,
  CheckCircle, FileEdit, Clock, Filter,
} from 'lucide-react';
import type { Change, ChangeFilters } from '@/types/change';
import { formatDistanceToNow, format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { LinkButton } from '@/components/ui/link-button';

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_TABS = [
  { value: '',             label: 'Tất cả' },
  { value: 'DRAFT',        label: 'Nháp' },
  { value: 'SUBMITTED',    label: 'Chờ duyệt' },
  { value: 'APPROVED',     label: 'Đã duyệt' },
  { value: 'SCHEDULED',    label: 'Lên lịch' },
  { value: 'IMPLEMENTING', label: 'Triển khai' },
  { value: 'COMPLETED',    label: 'Hoàn thành' },
  { value: 'REJECTED',     label: 'Từ chối' },
];

const TYPE_CONFIG: Record<string, { label: string; cls: string }> = {
  STANDARD:  { label: 'Tiêu chuẩn',   cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  NORMAL:    { label: 'Thông thường',  cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  EMERGENCY: { label: 'Khẩn cấp',     cls: 'bg-red-50 text-red-700 border-red-200' },
};

const PAGE_SIZE = 20;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ChangesPage() {
  const router    = useRouter();
  const canCreate = usePermission('change', 'create');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters]         = useState<ChangeFilters>({ page: 1, pageSize: PAGE_SIZE });

  const { data, isLoading, refetch } = useChanges(filters);
  const changes: Change[] = data?.data ?? [];
  const total      = data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const setStatus   = (s: string) => setFilters((f) => ({ ...f, status: s || undefined, page: 1 }));
  const doSearch    = () => setFilters((f) => ({ ...f, search: searchInput || undefined, page: 1 }));
  const clearSearch = () => { setSearchInput(''); setFilters((f) => ({ ...f, search: undefined })); };

  const draftCnt        = changes.filter((c) => c.status === 'DRAFT').length;
  const submittedCnt    = changes.filter((c) => c.status === 'SUBMITTED').length;
  const implementingCnt = changes.filter((c) => c.status === 'IMPLEMENTING').length;

  const page = filters.page ?? 1;

  return (
    <div className="space-y-4">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-500 flex items-center justify-center">
            <GitPullRequest className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Yêu cầu thay đổi</h1>
            <p className="text-xs text-muted-foreground">Change Management · {total} CR</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg"
            onClick={() => void refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          {canCreate && (
            <LinkButton href="/changes/new" size="sm"
              className="h-8 gap-1.5 rounded-lg text-xs bg-violet-600 hover:bg-violet-700 text-white">
              <Plus className="h-3.5 w-3.5" /> Tạo CR
            </LinkButton>
          )}
        </div>
      </div>

      {/* ── Stats ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: GitPullRequest, label: 'Tổng CR',          value: total,          color: 'text-slate-700',   bg: 'bg-slate-100' },
          { icon: FileEdit,       label: 'Bản nháp',         value: draftCnt,       color: 'text-slate-500',   bg: 'bg-slate-100' },
          { icon: Clock,          label: 'Chờ duyệt',        value: submittedCnt,   color: 'text-amber-600',   bg: 'bg-amber-100' },
          { icon: CheckCircle,    label: 'Đang triển khai',  value: implementingCnt, color: 'text-violet-600', bg: 'bg-violet-100' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-xl border shadow-sm px-4 py-3 flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${s.bg}`}>
                <Icon className={`h-4 w-4 ${s.color}`} />
              </div>
              <div>
                <p className={`text-xl font-bold leading-none ${s.color}`}>{s.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Filter + Table ─────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border shadow-sm">
        {/* Status tabs + search */}
        <div className="flex items-center gap-0 px-2 border-b overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const active = (filters.status ?? '') === tab.value;
            return (
              <button key={tab.value} onClick={() => setStatus(tab.value)}
                className={`px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all -mb-px ${
                  active
                    ? 'border-violet-500 text-violet-600'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <div className="ml-auto flex items-center gap-2 py-1.5 pr-2 shrink-0">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
              <Input className="h-7 pl-7 text-xs rounded-lg w-48" placeholder="Tìm mã CR, tiêu đề..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()}
              />
            </div>
            {filters.search && (
              <button className="text-xs text-muted-foreground hover:text-foreground"
                onClick={clearSearch}>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50/60">
                {['Mã CR', 'Tiêu đề thay đổi', 'Loại', 'Trạng thái', 'Phiếu CAB', 'Lịch triển khai', 'Tạo lúc'].map((h) => (
                  <th key={h} className="text-left px-4 py-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && Array.from({ length: 7 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3"><Skeleton className="h-4 rounded-md" /></td>
                  ))}
                </tr>
              ))}

              {!isLoading && changes.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-20">
                    <GitPullRequest className="h-10 w-10 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm text-muted-foreground">Không có yêu cầu thay đổi nào</p>
                    {canCreate && (
                      <LinkButton href="/changes/new" size="sm"
                        className="mt-3 gap-1.5 text-xs bg-violet-600 hover:bg-violet-700 text-white rounded-lg">
                        <Plus className="h-3.5 w-3.5" /> Tạo mới
                      </LinkButton>
                    )}
                  </td>
                </tr>
              )}

              {!isLoading && changes.map((row) => {
                const typeCfg      = TYPE_CONFIG[row.typeCode] ?? { label: row.typeCode, cls: 'bg-gray-50 text-gray-600 border-gray-200' };
                const approvedCnt  = row.approvals?.filter((a) => a.vote === 'APPROVE').length ?? 0;
                const totalVotes   = row.approvals?.length ?? 0;

                return (
                  <tr key={row.id}
                    onClick={() => router.push(`/changes/${row.id}`)}
                    className="hover:bg-violet-50/40 cursor-pointer transition-colors group"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-violet-600 group-hover:text-violet-700">
                        {row.crNo}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="font-medium text-sm line-clamp-1 group-hover:text-primary transition-colors">{row.title}</p>
                      {row.creator?.fullName && (
                        <p className="text-[11px] text-muted-foreground">{row.creator.fullName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${typeCfg.cls}`}>
                        {typeCfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {totalVotes > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <div className="flex gap-0.5">
                            {row.approvals?.map((a, idx) => (
                              <span key={`${row.id}-${a.userId}-${idx}`}
                                className={`w-2 h-2 rounded-full ${
                                  a.vote === 'APPROVE' ? 'bg-emerald-500'
                                  : a.vote === 'REJECT' ? 'bg-red-500'
                                  : 'bg-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-muted-foreground">{approvedCnt}/{totalVotes}</span>
                        </div>
                      ) : (
                        <span className="text-slate-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.scheduledAt ? (
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(row.scheduledAt), { locale: vi, addSuffix: true })}
                        </span>
                      ) : (
                        <span className="text-slate-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[11px] text-muted-foreground">{format(new Date(row.createdAt), 'dd/MM/yyyy')}</p>
                      <p className="text-[11px] text-muted-foreground/60">{format(new Date(row.createdAt), 'HH:mm')}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} / {total} CR
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-7 w-7 p-0 rounded-lg"
                disabled={page === 1}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="text-xs text-muted-foreground px-2">Trang {page} / {totalPages}</span>
              <Button variant="outline" size="sm" className="h-7 w-7 p-0 rounded-lg"
                disabled={page >= totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
