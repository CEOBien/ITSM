 'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api/axios';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  Cpu, MemoryStick, Clock, Database, Users,
  Activity, AlertTriangle, CheckCircle2, RefreshCw,
  Server, Wifi, TrendingUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SystemMetrics {
  cpu: { usagePct: number; cores: number; model: string };
  memory: { totalMb: number; usedMb: number; freeMb: number; usagePct: number };
  process: { uptimeSeconds: number; heapUsedMb: number; heapTotalMb: number; rssMb: number; pid: number; nodeVersion: string };
  system: { hostname: string; platform: string; osUptimeSeconds: number; loadAvg: number[] };
  database: { status: string; activeIncidents: number; totalIncidents: number; totalUsers: number; totalChanges: number };
  sessions: { activeUsersLast1h: number; activeUsersLast24h: number };
  incidentStats: { byStatus: Record<string, number>; slaBreached: number; slaWarning: number };
  timestamp: string;
}

// ─── Gauge component ─────────────────────────────────────────────────────────

function Gauge({
  value, max = 100, label, sublabel, size = 120,
  colorFn,
}: {
  value: number; max?: number; label: string; sublabel?: string;
  size?: number; colorFn?: (pct: number) => string;
}) {
  const pct = Math.min((value / max) * 100, 100);
  const color = colorFn ? colorFn(pct) : pct > 85 ? '#ef4444' : pct > 65 ? '#f59e0b' : '#10b981';
  const radius = size * 0.38;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = (pct / 100) * circumference * 0.75; // 270deg arc
  const rotation = -135; // start at bottom-left

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size * 0.75 }}>
        <svg width={size} height={size * 0.85} viewBox={`0 0 ${size} ${size * 0.85}`} className="-mt-2">
          {/* Track */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke="#e5e7eb" strokeWidth={size * 0.07}
            strokeDasharray={`${circumference * 0.75} ${circumference}`}
            strokeDashoffset={0}
            transform={`rotate(${rotation}, ${size / 2}, ${size / 2})`}
            strokeLinecap="round"
          />
          {/* Value arc */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={color} strokeWidth={size * 0.07}
            strokeDasharray={`${strokeDash} ${circumference}`}
            strokeDashoffset={0}
            transform={`rotate(${rotation}, ${size / 2}, ${size / 2})`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.8s ease' }}
          />
          {/* Center text */}
          <text x={size / 2} y={size / 2 - 2} textAnchor="middle" dominantBaseline="middle"
            fontSize={size * 0.18} fontWeight="700" fill={color}>
            {Math.round(pct)}%
          </text>
          <text x={size / 2} y={size / 2 + size * 0.14} textAnchor="middle"
            fontSize={size * 0.1} fill="#6b7280">
            {sublabel}
          </text>
        </svg>
      </div>
      <p className="text-xs font-medium text-muted-foreground text-center leading-tight">{label}</p>
    </div>
  );
}

// ─── Metric card ─────────────────────────────────────────────────────────────

function MetricCard({ icon, label, value, sub, accent = false }: {
  icon: React.ReactNode; label: string; value: string | number; sub?: string; accent?: boolean;
}) {
  return (
    <div className={`rounded-2xl border p-4 flex items-center gap-3 shadow-sm ${accent ? 'bg-primary/5 border-primary/20' : 'bg-white'}`}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accent ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-bold leading-tight truncate">{value}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Status bar ──────────────────────────────────────────────────────────────

function StatusBar({ value, max, colorCls }: { value: number; max: number; colorCls: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="h-2 bg-muted rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-700 ${colorCls}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function formatUptime(s: number): string {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

const STATUS_VI: Record<string, string> = {
  NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', ESCALATED: 'Đã leo thang',
  PENDING: 'Chờ phản hồi', RESOLVED: 'Đã giải quyết', CLOSED: 'Đã đóng',
};
const STATUS_COLOR: Record<string, string> = {
  NEW: 'bg-blue-400', IN_PROGRESS: 'bg-purple-400', ESCALATED: 'bg-red-400',
  PENDING: 'bg-amber-400', RESOLVED: 'bg-emerald-400', CLOSED: 'bg-gray-400',
};

// ─── Page ────────────────────────────────────────────────────────────────────

export default function MonitorPage() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await api.get<{ data: SystemMetrics }>('/monitor');
      const payload = (res.data as unknown as { data?: SystemMetrics }).data ?? (res.data as unknown as SystemMetrics);
      setMetrics(payload);
      setLastUpdate(new Date());
    } catch {
      // lỗi kết nối — giữ dữ liệu cũ
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => void fetchMetrics(), 5000);
    return () => clearInterval(t);
  }, [autoRefresh, fetchMetrics]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64 rounded-xl" />
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3].map((i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!metrics) return <p className="text-muted-foreground">Không lấy được dữ liệu monitor</p>;

  const { cpu, memory, process: proc, system, database, sessions, incidentStats } = metrics;
  const totalIncidentStatus = Object.values(incidentStats.byStatus).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Giám sát Hệ thống
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Cập nhật mỗi 5 giây · {lastUpdate ? format(lastUpdate, 'HH:mm:ss', { locale: vi }) : '—'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
            <input
              type="checkbox" checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            Tự động làm mới
          </label>
          <Button size="sm" variant="outline" className="gap-1.5 rounded-xl h-8"
            onClick={() => void fetchMetrics()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* ── Gauges: CPU & Memory ─────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4">
        {/* CPU */}
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">CPU</span>
            <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${
              cpu.usagePct > 85 ? 'bg-red-100 text-red-700' : cpu.usagePct > 65 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
            }`}>{cpu.usagePct}%</span>
          </div>
          <div className="flex items-center justify-center mb-4">
            <Gauge value={cpu.usagePct} label="Sử dụng CPU" sublabel={`${cpu.cores} cores`} size={150} />
          </div>
          <div className="text-xs text-muted-foreground text-center truncate">{cpu.model}</div>
          <div className="mt-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Tải hệ thống</span>
              <span className="font-mono">{system.loadAvg.join(' / ')}</span>
            </div>
          </div>
        </div>

        {/* Memory */}
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <MemoryStick className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">RAM</span>
            <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${
              memory.usagePct > 90 ? 'bg-red-100 text-red-700' : memory.usagePct > 75 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
            }`}>{memory.usagePct}%</span>
          </div>
          <div className="flex items-center justify-center mb-4">
            <Gauge value={memory.usedMb} max={memory.totalMb}
              label="Bộ nhớ đã dùng"
              sublabel={`${memory.usedMb} MB`}
              size={150}
            />
          </div>
          <div className="space-y-2 text-xs">
            {[
              { label: 'Tổng RAM', value: `${memory.totalMb} MB`, pct: 100, cls: 'bg-gray-200' },
              { label: 'Đang dùng', value: `${memory.usedMb} MB`, pct: memory.usagePct, cls: memory.usagePct > 90 ? 'bg-red-400' : memory.usagePct > 75 ? 'bg-amber-400' : 'bg-emerald-400' },
              { label: 'Còn trống', value: `${memory.freeMb} MB`, pct: 100 - memory.usagePct, cls: 'bg-blue-300' },
            ].map((r) => (
              <div key={r.label}>
                <div className="flex justify-between mb-0.5">
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className="font-mono font-medium">{r.value}</span>
                </div>
                <StatusBar value={r.pct} max={100} colorCls={r.cls} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Session & DB ────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard icon={<Users className="h-4 w-4" />} label="User online (1 giờ)" value={sessions.activeUsersLast1h} sub="người đang hoạt động" accent />
        <MetricCard icon={<TrendingUp className="h-4 w-4" />} label="User hoạt động (24h)" value={sessions.activeUsersLast24h} />
        <MetricCard icon={<Database className="h-4 w-4" />} label="Trạng thái DB" value={database.status === 'ok' ? 'Kết nối tốt' : 'Lỗi kết nối'} sub={`${database.totalUsers} users`} />
        <MetricCard icon={<Server className="h-4 w-4" />} label="Uptime Server" value={formatUptime(system.osUptimeSeconds)} sub={system.hostname} />
      </div>

      {/* ── Process & Incident stats ─────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4">
        {/* Node.js Process */}
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Server className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Tiến trình Node.js</span>
            <span className="ml-auto text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">Running</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: 'PID', value: proc.pid },
              { label: 'Node.js', value: proc.nodeVersion },
              { label: 'Uptime', value: formatUptime(proc.uptimeSeconds) },
              { label: 'RSS Memory', value: `${proc.rssMb} MB` },
              { label: 'Heap dùng', value: `${proc.heapUsedMb} MB` },
              { label: 'Heap tổng', value: `${proc.heapTotalMb} MB` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-muted/30 rounded-xl p-2.5">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
                <p className="font-mono font-semibold mt-0.5">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Heap utilization</span>
              <span>{Math.round((proc.heapUsedMb / proc.heapTotalMb) * 100)}%</span>
            </div>
            <StatusBar value={proc.heapUsedMb} max={proc.heapTotalMb} colorCls="bg-blue-400" />
          </div>
        </div>

        {/* Incident stats */}
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Thống kê Sự cố</span>
          </div>

          {/* SLA alerts */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className={`rounded-xl p-3 border ${incidentStats.slaBreached > 0 ? 'bg-red-50 border-red-200' : 'bg-muted/30 border-transparent'}`}>
              <div className="flex items-center gap-1 mb-1">
                {incidentStats.slaBreached > 0
                  ? <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
                  : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                <span className="text-xs font-medium">Vi phạm SLA</span>
              </div>
              <p className={`text-2xl font-bold ${incidentStats.slaBreached > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                {incidentStats.slaBreached}
              </p>
            </div>
            <div className={`rounded-xl p-3 border ${incidentStats.slaWarning > 0 ? 'bg-amber-50 border-amber-200' : 'bg-muted/30 border-transparent'}`}>
              <div className="flex items-center gap-1 mb-1">
                <AlertTriangle className={`h-3.5 w-3.5 ${incidentStats.slaWarning > 0 ? 'text-amber-600' : 'text-muted-foreground'}`} />
                <span className="text-xs font-medium">Cảnh báo SLA</span>
              </div>
              <p className={`text-2xl font-bold ${incidentStats.slaWarning > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                {incidentStats.slaWarning}
              </p>
            </div>
          </div>

          {/* Phân bổ theo trạng thái */}
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Phân bổ theo trạng thái</p>
          <div className="space-y-2">
            {Object.entries(incidentStats.byStatus).map(([status, count]) => (
              <div key={status}>
                <div className="flex justify-between text-xs mb-1">
                  <span>{STATUS_VI[status] ?? status}</span>
                  <span className="font-semibold">{count} <span className="text-muted-foreground font-normal">({totalIncidentStatus > 0 ? Math.round((count / totalIncidentStatus) * 100) : 0}%)</span></span>
                </div>
                <StatusBar value={count} max={totalIncidentStatus} colorCls={STATUS_COLOR[status] ?? 'bg-gray-400'} />
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t grid grid-cols-3 gap-2 text-center text-xs">
            <div>
              <p className="text-lg font-bold">{database.totalIncidents}</p>
              <p className="text-muted-foreground">Tổng</p>
            </div>
            <div>
              <p className="text-lg font-bold text-amber-600">{database.activeIncidents}</p>
              <p className="text-muted-foreground">Đang mở</p>
            </div>
            <div>
              <p className="text-lg font-bold">{database.totalChanges}</p>
              <p className="text-muted-foreground">Change</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── System info ──────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border shadow-sm p-5">
        <div className="flex items-center gap-2 mb-3">
          <Wifi className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Thông tin hệ thống</span>
        </div>
        <div className="grid grid-cols-4 gap-3 text-sm">
          {[
            { label: 'Hostname', value: system.hostname },
            { label: 'Nền tảng', value: system.platform },
            { label: 'CPU Cores', value: `${cpu.cores} cores` },
            { label: 'Uptime OS', value: formatUptime(system.osUptimeSeconds) },
          ].map(({ label, value }) => (
            <div key={label} className="bg-muted/30 rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
              <p className="font-medium mt-0.5 text-sm truncate" title={value}>{value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
