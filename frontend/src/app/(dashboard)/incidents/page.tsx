'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useIncidents } from '@/hooks/useIncidents';
import { usePermission } from '@/hooks/usePermission';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { StatusBadge, PriorityBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Plus, Search, RefreshCw, AlertTriangle, Clock,
  ChevronLeft, ChevronRight, X, CheckCircle2, Flame,
  ShieldAlert, Filter, ChevronRight as ArrowRight,
} from 'lucide-react';
import type { Incident, IncidentFilters } from '@/types/incident';
import type { LookupValue } from '@/types/common';
import { format } from 'date-fns';
import { LinkButton } from '@/components/ui/link-button';

// ─── SLA countdown ────────────────────────────────────────────────────────────

function formatCountdown(ms: number): string {
  const abs = Math.abs(ms);
  const d = Math.floor(abs / 86_400_000);
  const h = Math.floor((abs % 86_400_000) / 3_600_000);
  const m = Math.floor((abs % 3_600_000) / 60_000);
  const s = Math.floor((abs % 60_000) / 1000);
  if (d > 0) return `${d}n ${h}g`;
  if (h > 0) return `${h}g ${m}p`;
  if (m > 0) return `${m}p ${s}s`;
  return `${s}s`;
}

function SlaCell({ slaResolutionDue, slaBreachedAt, isClosed }: {
  slaResolutionDue?: string | null;
  slaBreachedAt?: string | null;
  isClosed: boolean;
}) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (isClosed || !slaResolutionDue) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [isClosed, slaResolutionDue]);

  if (!slaResolutionDue) return <span className="text-slate-300 text-xs">—</span>;
  if (isClosed) return <span className="text-xs text-emerald-600 font-medium">✓ Xong</span>;

  const ms = new Date(slaResolutionDue).getTime() - Date.now();
  const breached = slaBreachedAt != null || ms <= 0;
  const warning  = !breached && ms <= 30 * 60_000;

  return (
    <span className={`text-xs font-mono font-semibold tabular-nums ${
      breached ? 'text-red-600' : warning ? 'text-amber-600' : 'text-emerald-700'
    }`}>
      {breached ? `⚠ +${formatCountdown(ms)}` : formatCountdown(ms)}
    </span>
  );
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_TABS = [
  { value: '',            label: 'Tất cả' },
  { value: 'NEW',         label: 'Mới' },
  { value: 'IN_PROGRESS', label: 'Đang xử lý' },
  { value: 'ESCALATED',   label: 'Leo thang' },
  { value: 'PENDING',     label: 'Chờ phản hồi' },
  { value: 'RESOLVED',    label: 'Đã giải quyết' },
  { value: 'CLOSED',      label: 'Đã đóng' },
];

const PRIORITY_DOT: Record<string, string> = {
  P1: 'bg-red-500',
  P2: 'bg-orange-500',
  P3: 'bg-amber-400',
  P4: 'bg-blue-400',
};

const PAGE_SIZE = 20;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function IncidentsPage() {
  const router    = useRouter();
  const canCreate = usePermission('incident', 'create');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState<IncidentFilters>({ page: 1, pageSize: PAGE_SIZE });

  const { data: lookups = [] } = useQuery({
    queryKey: ['admin', 'lookup-values'],
    queryFn: () => api.get<{ data: LookupValue[] }>('/admin/lookup-values').then((r) => r.data.data ?? []),
  });

  const { data, isLoading, refetch } = useIncidents(filters);
  const incidents: Incident[] = data?.data ?? [];
  const total      = data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const setStatus  = (s: string) => setFilters((f) => ({ ...f, status: s || undefined, page: 1 }));
  const doSearch   = () => setFilters((f) => ({ ...f, search: searchInput || undefined, page: 1 }));
  const clearSearch = () => { setSearchInput(''); setFilters((f) => ({ ...f, search: undefined })); };

  const getCatLabel = (code?: string | null) =>
    lookups.find((l) => l.groupCode === 'CATEGORY' && l.code === code)?.label ?? code ?? '—';

  const newCnt      = incidents.filter((i) => i.status === 'NEW').length;
  const inProgCnt   = incidents.filter((i) => i.status === 'IN_PROGRESS').length;
  const breachedCnt = incidents.filter((i) => i.slaBreachedAt && !['RESOLVED','CLOSED'].includes(i.status)).length;

  const page = filters.page ?? 1;

  return (
    <div className="space-y-4">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-500 flex items-center justify-center">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Quản lý sự cố</h1>
            <p className="text-xs text-muted-foreground">Incident Management · {total} sự cố</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg"
            onClick={() => void refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          {canCreate && (
            <LinkButton href="/incidents/new" size="sm"
              className="h-8 gap-1.5 rounded-lg text-xs bg-orange-500 hover:bg-orange-600 text-white">
              <Plus className="h-3.5 w-3.5" /> Tạo sự cố
            </LinkButton>
          )}
        </div>
      </div>

      {/* ── Stats ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Flame,       label: 'Tổng sự cố',   value: total,       color: 'text-slate-700',  bg: 'bg-slate-100' },
          { icon: AlertTriangle, label: 'Mới',         value: newCnt,      color: 'text-blue-600',   bg: 'bg-blue-100' },
          { icon: Clock,       label: 'Đang xử lý',   value: inProgCnt,   color: 'text-amber-600',  bg: 'bg-amber-100' },
          { icon: ShieldAlert, label: 'Vi phạm SLA',  value: breachedCnt, color: 'text-red-600',    bg: 'bg-red-100' },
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

      {/* ── Filter bar ─────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border shadow-sm">
        {/* Status tabs */}
        <div className="flex items-center gap-0 px-2 border-b overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const active = (filters.status ?? '') === tab.value;
            return (
              <button key={tab.value} onClick={() => setStatus(tab.value)}
                className={`px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-all -mb-px ${
                  active
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          {/* Search */}
          <div className="ml-auto flex items-center gap-2 py-1.5 pr-2 shrink-0">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
              <Input className="h-7 pl-7 text-xs rounded-lg w-48" placeholder="Tìm mã, tiêu đề..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()}
              />
            </div>
            {filters.search && (
              <button className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5"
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
                {['Mã ticket', 'Tiêu đề sự cố', 'Trạng thái', 'Ưu tiên', 'Nhóm xử lý', 'SLA', 'Tạo lúc'].map((h) => (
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

              {!isLoading && incidents.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-20">
                    <CheckCircle2 className="h-10 w-10 mx-auto mb-2 text-slate-200" />
                    <p className="text-sm text-muted-foreground">Không có sự cố nào</p>
                    {canCreate && (
                      <LinkButton href="/incidents/new" size="sm"
                        className="mt-3 gap-1.5 text-xs bg-orange-500 hover:bg-orange-600 text-white rounded-lg">
                        <Plus className="h-3.5 w-3.5" /> Tạo mới
                      </LinkButton>
                    )}
                  </td>
                </tr>
              )}

              {!isLoading && incidents.map((row) => {
                const isClosed = ['RESOLVED', 'CLOSED'].includes(row.status);
                return (
                  <tr key={row.id}
                    onClick={() => router.push(`/incidents/${row.id}`)}
                    className="hover:bg-orange-50/40 cursor-pointer transition-colors group"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-orange-600 group-hover:text-orange-700">
                        {row.ticketNo}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="font-medium text-sm line-clamp-1 group-hover:text-primary transition-colors">{row.title}</p>
                      {row.categoryCode && (
                        <p className="text-[11px] text-muted-foreground">{getCatLabel(row.categoryCode)}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_DOT[row.priorityCode] ?? 'bg-slate-300'}`} />
                        <PriorityBadge priority={row.priorityCode} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {row.assignedGroup ? (
                        <span className="text-xs text-slate-600">{row.assignedGroup.name}</span>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <SlaCell
                        slaResolutionDue={row.slaResolutionDue}
                        slaBreachedAt={row.slaBreachedAt}
                        isClosed={isClosed}
                      />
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
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} / {total} sự cố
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
