'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/lib/api/dashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertTriangle,
  GitPullRequest,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Timer,
  BarChart3,
  CalendarDays,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { SlaComplianceChart } from '@/components/charts/SlaComplianceChart';
import { IncidentTrendChart } from '@/components/charts/IncidentTrendChart';
import { StatusDistributionChart } from '@/components/charts/StatusDistributionChart';

// ─── Date range helpers ───────────────────────────────────────────────────────

type PresetKey = '7d' | '14d' | '30d' | '90d' | 'custom';

interface DateRange { from: string; to: string }

const PRESETS: { key: PresetKey; label: string }[] = [
  { key: '7d',  label: '7 ngày' },
  { key: '14d', label: '14 ngày' },
  { key: '30d', label: '30 ngày' },
  { key: '90d', label: '90 ngày' },
  { key: 'custom', label: 'Tùy chọn' },
];

function todayStr() {
  return new Date().toISOString().split('T')[0]!;
}

function daysAgoStr(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0]!;
}

function presetToRange(key: PresetKey): DateRange {
  const to = todayStr();
  switch (key) {
    case '7d':  return { from: daysAgoStr(6),  to };
    case '14d': return { from: daysAgoStr(13), to };
    case '30d': return { from: daysAgoStr(29), to };
    case '90d': return { from: daysAgoStr(89), to };
    default:    return { from: daysAgoStr(29), to };
  }
}

// ─── Date range picker ────────────────────────────────────────────────────────

function DateRangePicker({
  preset,
  range,
  onPreset,
  onRange,
}: {
  preset: PresetKey;
  range: DateRange;
  onPreset: (k: PresetKey) => void;
  onRange: (r: DateRange) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1 p-0.5 bg-muted rounded-lg">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            onClick={() => onPreset(p.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              preset === p.key
                ? 'bg-white text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="flex items-center gap-1.5 text-xs">
          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="date"
            value={range.from}
            max={range.to}
            onChange={(e) => onRange({ ...range, from: e.target.value })}
            className="h-7 w-36 text-xs rounded-lg"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="date"
            value={range.to}
            min={range.from}
            max={todayStr()}
            onChange={(e) => onRange({ ...range, to: e.target.value })}
            className="h-7 w-36 text-xs rounded-lg"
          />
        </div>
      )}

      <span className="text-xs text-muted-foreground">
        {range.from} → {range.to}
      </span>
    </div>
  );
}

// ─── Summary cards ────────────────────────────────────────────────────────────

function SummaryCard({
  title,
  value,
  icon: Icon,
  description,
  variant = 'default',
  isLoading,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  description?: string;
  variant?: 'default' | 'danger' | 'warning' | 'success';
  isLoading?: boolean;
}) {
  const colorMap = {
    default: 'text-blue-600 bg-blue-50',
    danger:  'text-red-600 bg-red-50',
    warning: 'text-amber-600 bg-amber-50',
    success: 'text-green-600 bg-green-50',
  };

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={`p-2 rounded-lg ${colorMap[variant]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value.toLocaleString('vi-VN')}</div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  );
}

function MttrCard({ range, isLoading }: { range: DateRange; isLoading: boolean }) {
  const { data } = useQuery({
    queryKey: ['dashboard', 'mttr', range],
    queryFn: () => dashboardApi.getMttr(range.from, range.to),
    staleTime: 5 * 60_000,
  });

  if (isLoading || !data) return <Skeleton className="h-32 w-full" />;

  const hours = Math.floor(data.totalMttrMinutes / 60);
  const mins  = data.totalMttrMinutes % 60;
  const label = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">MTTR (trung bình)</CardTitle>
        <div className="p-2 rounded-lg text-purple-600 bg-purple-50">
          <Timer className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{label}</div>
        <p className="text-xs text-muted-foreground mt-1">
          Dựa trên {data.totalResolved.toLocaleString('vi-VN')} ticket đã giải quyết
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Charts tab bar ───────────────────────────────────────────────────────────

type ChartTab = 'sla' | 'trend' | 'incident-status' | 'change-status';

const CHART_TABS: { key: ChartTab; label: string }[] = [
  { key: 'sla',            label: 'SLA' },
  { key: 'trend',          label: 'Xu hướng' },
  { key: 'incident-status', label: 'Phân bố sự cố' },
  { key: 'change-status',  label: 'Phân bố CR' },
];

function ChartSection({ range }: { range: DateRange }) {
  const [activeTab, setActiveTab] = useState<ChartTab>('sla');

  const { data: slaData, isLoading: slaLoading } = useQuery({
    queryKey: ['dashboard', 'sla-report', range],
    queryFn: () => dashboardApi.getSlaReport(range.from, range.to),
    staleTime: 5 * 60_000,
  });

  const { data: trendData, isLoading: trendLoading } = useQuery({
    queryKey: ['dashboard', 'trend', range],
    queryFn: () => dashboardApi.getIncidentTrend(range.from, range.to),
    staleTime: 5 * 60_000,
  });

  const { data: incStatusData, isLoading: incStatusLoading } = useQuery({
    queryKey: ['dashboard', 'incident-by-status', range],
    queryFn: () => dashboardApi.getIncidentByStatus(range.from, range.to),
    staleTime: 5 * 60_000,
  });

  const { data: crStatusData, isLoading: crStatusLoading } = useQuery({
    queryKey: ['dashboard', 'change-by-status', range],
    queryFn: () => dashboardApi.getChangeByStatus(range.from, range.to),
    staleTime: 5 * 60_000,
  });

  const isLoading = { sla: slaLoading, trend: trendLoading, 'incident-status': incStatusLoading, 'change-status': crStatusLoading }[activeTab];

  return (
    <Card>
      {/* Tab bar */}
      <div className="flex items-center border-b px-4">
        {CHART_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-3 text-xs font-medium border-b-2 -mb-px whitespace-nowrap transition-all ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <CardContent className="pt-4">
        {/* SLA */}
        {activeTab === 'sla' && (
          <>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 mb-4">
              <BarChart3 className="h-4 w-4 text-blue-500" />
              Tỷ lệ tuân thủ SLA theo Priority
            </CardTitle>
            {isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <>
                <SlaComplianceChart data={slaData ?? []} />
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-2 font-medium">Priority</th>
                        <th className="text-right py-2 font-medium">Tổng</th>
                        <th className="text-right py-2 font-medium">Vi phạm</th>
                        <th className="text-right py-2 font-medium">Tuân thủ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(slaData ?? []).map((row) => (
                        <tr key={row.priority} className="border-b last:border-0">
                          <td className="py-2 font-medium">{row.label}</td>
                          <td className="py-2 text-right">{row.total}</td>
                          <td className="py-2 text-right text-red-600">{row.breached}</td>
                          <td className={`py-2 text-right font-semibold ${
                            row.compliance >= 90 ? 'text-green-600'
                            : row.compliance >= 70 ? 'text-amber-600'
                            : 'text-red-600'
                          }`}>
                            {row.compliance}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}

        {/* Trend */}
        {activeTab === 'trend' && (
          <>
            <CardTitle className="text-sm font-semibold mb-4">Xu hướng sự cố theo ngày</CardTitle>
            {isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <IncidentTrendChart data={trendData ?? []} />
            )}
          </>
        )}

        {/* Incident by status */}
        {activeTab === 'incident-status' && (
          <>
            <CardTitle className="text-sm font-semibold mb-4">Phân bố sự cố theo trạng thái</CardTitle>
            {isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <StatusDistributionChart data={incStatusData ?? []} />
            )}
          </>
        )}

        {/* Change by status */}
        {activeTab === 'change-status' && (
          <>
            <CardTitle className="text-sm font-semibold mb-4">Phân bố Change Request theo trạng thái</CardTitle>
            {isLoading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <StatusDistributionChart data={crStatusData ?? []} />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const [preset, setPreset] = useState<PresetKey>('30d');
  const [range, setRange] = useState<DateRange>(presetToRange('30d'));

  const handlePreset = (k: PresetKey) => {
    setPreset(k);
    if (k !== 'custom') setRange(presetToRange(k));
  };

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => dashboardApi.getSummary(),
    refetchInterval: 60_000,
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tổng quan</h1>
          <p className="text-muted-foreground text-sm">
            Xin chào,{' '}
            <span className="font-medium text-foreground">{user?.fullName}</span>.
            Đây là tình trạng hệ thống.
          </p>
        </div>
      </div>

      {/* Summary cards — luôn là trạng thái thực tế hiện tại, không phụ thuộc vào bộ lọc */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Sự cố đang mở"
          value={data?.incidents.open ?? 0}
          icon={AlertTriangle}
          description="Chưa được đóng"
          variant="default"
          isLoading={isLoading}
        />
        <SummaryCard
          title="Đã leo thang"
          value={data?.incidents.escalated ?? 0}
          icon={TrendingUp}
          description="Cần xử lý khẩn cấp"
          variant="danger"
          isLoading={isLoading}
        />
        <SummaryCard
          title="Vi phạm SLA"
          value={data?.incidents.slaBreached ?? 0}
          icon={Clock}
          description="Quá thời hạn xử lý"
          variant="warning"
          isLoading={isLoading}
        />
        <SummaryCard
          title="CR chờ phê duyệt"
          value={data?.changes.pendingApproval ?? 0}
          icon={GitPullRequest}
          description="Change Request cần CAB vote"
          variant="warning"
          isLoading={isLoading}
        />
        <SummaryCard
          title="Giải quyết hôm nay"
          value={data?.incidents.resolvedToday ?? 0}
          icon={CheckCircle2}
          description="Ticket resolved trong ngày"
          variant="success"
          isLoading={isLoading}
        />
        <SummaryCard
          title="Đóng hôm nay"
          value={data?.incidents.closedToday ?? 0}
          icon={XCircle}
          description="Ticket closed trong ngày"
          variant="success"
          isLoading={isLoading}
        />
        <MttrCard range={range} isLoading={isLoading} />
      </div>

      {/* Date range filter + charts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-sm font-semibold text-foreground">Biểu đồ thống kê</h2>
          <DateRangePicker
            preset={preset}
            range={range}
            onPreset={handlePreset}
            onRange={setRange}
          />
        </div>
        <ChartSection range={range} />
      </div>
    </div>
  );
}
