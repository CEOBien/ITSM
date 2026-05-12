'use client';

export const dynamic = 'force-dynamic';

import { use, useState, useEffect, useCallback, useRef } from 'react';
import {
  useIncident,
  useTransitionIncident,
  useResolveIncident,
  useAddIncidentComment,
  useIncidentAuditLog,
  useTakeIncident,
  useTransferGroup,
  useUploadAttachment,
  useDeleteAttachment,
  useAvailableActions,
} from '@/hooks/useIncidents';
import { incidentApi } from '@/lib/api/incidents';
import type { AvailableAction } from '@/lib/api/incidents';
import { usePermission } from '@/hooks/usePermission';
import { useAuthStore } from '@/stores/authStore';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { StatusBadge, PriorityBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft, CheckCircle, PlayCircle, AlertTriangle, XCircle,
  MessageSquare, History, Paperclip, Timer, CheckCircle2,
  Building2, User, Users, Clock, Info, Save, ArrowRightLeft,
  Upload, Download, Trash2, FileText, FileImage, FileSpreadsheet, File,
} from 'lucide-react';
import { LinkButton } from '@/components/ui/link-button';
import { format, formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { toast } from 'sonner';
import type { LookupValue } from '@/types/common';

// ─── Action button config ─────────────────────────────────────────────────────

type ButtonVariant = 'blue' | 'violet' | 'emerald' | 'amber' | 'orange' | 'slate' | 'red';

interface ActionButtonCfg {
  label: string;
  icon: React.ElementType;
  variant: ButtonVariant;
  needsModal?: boolean;
}

const VARIANT_CLS: Record<ButtonVariant, string> = {
  blue:    'border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300',
  violet:  'border-violet-200 text-violet-700 hover:bg-violet-50',
  emerald: 'border-emerald-200 text-emerald-700 hover:bg-emerald-50',
  amber:   'border-amber-200 text-amber-700 hover:bg-amber-50',
  orange:  'border-orange-200 text-orange-700 hover:bg-orange-50',
  slate:   'border-slate-200 text-slate-600 hover:bg-slate-50',
  red:     'border-red-200 text-red-600 hover:bg-red-50',
};

/**
 * Map action -> config hien thi button.
 * "Giải quyết" dung modal nen danh dau needsModal.
 */
function getActionButtonCfg(action: AvailableAction, incidentStatus: string): ActionButtonCfg {
  if (action.type === 'TAKE') {
    return { label: 'Tiếp nhận xử lý', icon: PlayCircle, variant: 'blue' };
  }
  if (action.type === 'TRANSFER') {
    return { label: 'Chuyển nhóm', icon: ArrowRightLeft, variant: 'violet' };
  }
  // TRANSITION — phan biet theo toStatus
  switch (action.toStatus) {
    case 'IN_PROGRESS':
      return { label: incidentStatus === 'PENDING' ? 'Tiếp tục xử lý' : 'Tiếp nhận xử lý', icon: PlayCircle, variant: 'blue' };
    case 'PENDING':
      return { label: 'Yêu cầu bổ sung', icon: AlertTriangle, variant: 'amber' };
    case 'ESCALATED':
      return { label: 'Leo thang', icon: AlertTriangle, variant: 'orange' };
    case 'RESOLVED':
      return { label: 'Giải quyết', icon: CheckCircle, variant: 'emerald', needsModal: true };
    case 'CLOSED':
      return {
        label: incidentStatus === 'PENDING' ? 'Đóng (không có phản hồi)' : 'Đóng ticket',
        icon: XCircle,
        variant: incidentStatus === 'PENDING' ? 'red' : 'slate',
      };
    default:
      return { label: action.label, icon: CheckCircle, variant: 'slate' };
  }
}

// ─── SLA helpers ─────────────────────────────────────────────────────────────

type SlaStatus = 'ok' | 'warning' | 'breached' | 'done';

function computeSla(
  createdAt: string,
  resolutionDue: string | null | undefined,
  slaBreachedAt: string | null | undefined,
  isResolved: boolean,
) {
  if (isResolved) return { status: 'done' as SlaStatus, pct: 100, remainingMs: 0 };
  if (!resolutionDue) return { status: 'ok' as SlaStatus, pct: 0, remainingMs: 0 };
  const start = new Date(createdAt).getTime();
  const end   = new Date(resolutionDue).getTime();
  const now   = Date.now();
  const total = end - start;
  const elapsed = Math.min(now - start, total);
  const pct = total > 0 ? Math.round((elapsed / total) * 100) : 0;
  const remainingMs = end - now;
  let status: SlaStatus = 'ok';
  if (slaBreachedAt || remainingMs <= 0) status = 'breached';
  else if (remainingMs <= 30 * 60_000) status = 'warning';
  return { status, pct: Math.min(pct, 100), remainingMs };
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Đã quá hạn';
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  if (h > 0) return `${h} giờ ${m} phút ${s}s`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
}

// ─── SLA Widget ──────────────────────────────────────────────────────────────

const SLA_CFG: Record<SlaStatus, {
  label: string; barCls: string; bgCls: string; borderCls: string;
  textCls: string; dotCls: string;
}> = {
  ok:      { label: 'Đúng hạn',    barCls: 'bg-emerald-500', bgCls: 'bg-emerald-50',   borderCls: 'border-emerald-200', textCls: 'text-emerald-700', dotCls: 'bg-emerald-400' },
  warning: { label: 'Sắp vi phạm', barCls: 'bg-amber-400',   bgCls: 'bg-amber-50',     borderCls: 'border-amber-200',   textCls: 'text-amber-700',   dotCls: 'bg-amber-400 animate-pulse' },
  breached:{ label: 'Đã vi phạm',  barCls: 'bg-red-500',     bgCls: 'bg-red-50',       borderCls: 'border-red-200',     textCls: 'text-red-700',     dotCls: 'bg-red-500 animate-pulse' },
  done:    { label: 'Hoàn thành',  barCls: 'bg-blue-400',    bgCls: 'bg-blue-50',      borderCls: 'border-blue-200',    textCls: 'text-blue-700',    dotCls: 'bg-blue-400' },
};

function SlaWidget({
  createdAt,
  slaResponseDue,
  slaResolutionDue,
  slaBreachedAt,
  firstResponseAt,
  resolvedAt,
  closedAt,
  isClosed,
}: {
  createdAt: string;
  slaResponseDue?: string | null;
  slaResolutionDue?: string | null;
  slaBreachedAt?: string | null;
  firstResponseAt?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  isClosed: boolean;
}) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (isClosed) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [isClosed]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sla = computeSla(createdAt, slaResolutionDue, slaBreachedAt, isClosed);
  const cfg = SLA_CFG[sla.status];

  return (
    <div className={`rounded-2xl border-2 ${cfg.borderCls} ${cfg.bgCls} p-5 space-y-4`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer className={`h-4 w-4 ${cfg.textCls}`} />
          <span className="text-sm font-semibold text-foreground">Trạng thái SLA</span>
        </div>
        <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.bgCls} ${cfg.textCls} border ${cfg.borderCls}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotCls}`} />
          {cfg.label}
        </span>
      </div>

      {/* Countdown */}
      {!isClosed && slaResolutionDue && (
        <div className="text-center py-2">
          <p className="text-xs text-muted-foreground mb-1">Thời gian còn lại</p>
          <p className={`text-3xl font-bold font-mono tabular-nums tracking-tight ${cfg.textCls}`}>
            {formatCountdown(sla.remainingMs)}
          </p>
        </div>
      )}
      {isClosed && (
        <div className="text-center py-2">
          <CheckCircle2 className={`h-10 w-10 mx-auto mb-1 ${cfg.textCls}`} />
          <p className={`text-sm font-semibold ${cfg.textCls}`}>Đã hoàn thành</p>
        </div>
      )}

      {/* Progress bar */}
      {slaResolutionDue && (
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>Đã dùng {sla.pct}%</span>
            <span>Còn lại {100 - sla.pct}%</span>
          </div>
          <div className="h-2.5 bg-white/70 rounded-full overflow-hidden border border-black/5">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${cfg.barCls}`}
              style={{ width: `${sla.pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Timeline dọc */}
      <div className="space-y-2.5 pt-1">
        <SlaRow icon={<Clock className="h-3.5 w-3.5" />} label="Bắt đầu" value={format(new Date(createdAt), 'dd/MM/yyyy HH:mm')} />
        {slaResponseDue && (
          <SlaRow icon={<Clock className="h-3.5 w-3.5" />} label="Hạn phản hồi" value={format(new Date(slaResponseDue), 'dd/MM/yyyy HH:mm')} />
        )}
        {slaResolutionDue && (
          <SlaRow
            icon={<Timer className="h-3.5 w-3.5" />}
            label="Hạn xử lý"
            value={format(new Date(slaResolutionDue), 'dd/MM/yyyy HH:mm')}
            highlight={sla.status === 'breached' ? 'red' : sla.status === 'warning' ? 'amber' : undefined}
          />
        )}
        {firstResponseAt && (
          <SlaRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Phản hồi lần đầu" value={format(new Date(firstResponseAt), 'dd/MM/yyyy HH:mm')} highlight="green" />
        )}
        {slaBreachedAt && (
          <SlaRow icon={<XCircle className="h-3.5 w-3.5" />} label="Vi phạm lúc" value={format(new Date(slaBreachedAt), 'dd/MM/yyyy HH:mm')} highlight="red" />
        )}
        {(resolvedAt ?? closedAt) && (
          <SlaRow icon={<CheckCircle className="h-3.5 w-3.5" />} label={closedAt ? 'Đóng lúc' : 'Giải quyết lúc'} value={format(new Date((closedAt ?? resolvedAt)!), 'dd/MM/yyyy HH:mm')} highlight="blue" />
        )}
      </div>
    </div>
  );
}

function SlaRow({
  icon, label, value, highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: 'red' | 'amber' | 'green' | 'blue';
}) {
  const cls = highlight === 'red' ? 'text-red-600 font-semibold'
    : highlight === 'amber' ? 'text-amber-600 font-semibold'
    : highlight === 'green' ? 'text-emerald-600'
    : highlight === 'blue'  ? 'text-blue-600'
    : 'text-foreground';
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-1.5 text-muted-foreground shrink-0">
        {icon}
        <span>{label}</span>
      </div>
      <span className={`font-medium ${cls}`}>{value}</span>
    </div>
  );
}

// ─── Form field ───────────────────────────────────────────────────────────────

// ─── Attachment helpers ───────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function AttachmentIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith('image/'))
    return <FileImage className="h-4 w-4 text-blue-500" />;
  if (mimeType === 'application/pdf')
    return <FileText className="h-4 w-4 text-red-500" />;
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel'))
    return <FileSpreadsheet className="h-4 w-4 text-green-600" />;
  if (mimeType.includes('word'))
    return <FileText className="h-4 w-4 text-blue-700" />;
  return <File className="h-4 w-4 text-muted-foreground" />;
}

// ─── Form field ───────────────────────────────────────────────────────────────

function Field({ label, value, span2 = false }: { label: string; value: React.ReactNode; span2?: boolean }) {
  return (
    <div className={span2 ? 'col-span-2' : ''}>
      <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
      <div className="min-h-[36px] px-3 py-2 text-sm rounded-xl border bg-white shadow-sm flex items-center gap-1.5">
        {value ?? <span className="text-muted-foreground/50">—</span>}
      </div>
    </div>
  );
}

function FieldArea({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
      <div className="px-3 py-2.5 text-sm rounded-xl border bg-white shadow-sm min-h-[90px] whitespace-pre-wrap leading-relaxed text-foreground/90">
        {value ?? <span className="text-muted-foreground/50">—</span>}
      </div>
    </div>
  );
}

function SectionTitle({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      {icon && <span className="text-primary opacity-80">{icon}</span>}
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</h3>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

// ─── Activity ─────────────────────────────────────────────────────────────────

const STATUS_DISPLAY: Record<string, string> = {
  NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', ESCALATED: 'Đã leo thang',
  PENDING: 'Chờ phản hồi', RESOLVED: 'Đã giải quyết', CLOSED: 'Đã đóng',
};
const ACTION_ICON: Record<string, { icon: string; cls: string }> = {
  CREATED:        { icon: '✦', cls: 'bg-blue-100 text-blue-700' },
  STATUS_CHANGED: { icon: '↔', cls: 'bg-purple-100 text-purple-700' },
  ASSIGNED:       { icon: '👤', cls: 'bg-green-100 text-green-700' },
  TAKEN:          { icon: '▶', cls: 'bg-blue-100 text-blue-700' },
  TRANSFERRED:    { icon: '⇌', cls: 'bg-violet-100 text-violet-700' },
  COMMENTED:      { icon: '💬', cls: 'bg-sky-100 text-sky-700' },
  UPDATED:        { icon: '✏', cls: 'bg-amber-100 text-amber-700' },
  SLA_BREACHED:   { icon: '🚨', cls: 'bg-red-100 text-red-700' },
  SLA_WARNING:    { icon: '⚠', cls: 'bg-amber-100 text-amber-700' },
};

type AuditLogRecord = {
  id?: string; action?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  note?: string | null;
  actor?: { fullName?: string } | null;
  createdAt?: string;
};

function buildDesc(log: AuditLogRecord): React.ReactNode {
  const { action, oldValue: ov = {}, newValue: nv = {} } = log;
  switch (action) {
    case 'CREATED':
      return <span>Ticket được tạo{nv?.priorityCode ? <> với ưu tiên <strong>{String(nv.priorityCode)}</strong></> : ''}</span>;
    case 'STATUS_CHANGED': {
      const from = ov?.status ? (STATUS_DISPLAY[String(ov.status)] ?? String(ov.status)) : '?';
      const to   = nv?.status ? (STATUS_DISPLAY[String(nv.status)] ?? String(nv.status)) : '?';
      return <span>Trạng thái: <strong className="text-muted-foreground">{from}</strong> → <strong>{to}</strong></span>;
    }
    case 'ASSIGNED': {
      const g = nv?.assignedGroupName ? String(nv.assignedGroupName) : null;
      const u = nv?.assignedUserName  ? String(nv.assignedUserName)  : null;
      return <span>Phân công{g ? <> nhóm <strong>{g}</strong></> : ''}{u ? <>, cán bộ <strong>{u}</strong></> : ''}</span>;
    }
    case 'COMMENTED':
      return <span>Thêm bình luận{nv?.isInternal === true ? <span className="ml-1 text-[10px] bg-yellow-100 text-yellow-700 px-1 py-0.5 rounded">Nội bộ</span> : ''}</span>;
    case 'TAKEN': {
      const u = nv?.assignedUserName ? String(nv.assignedUserName) : 'Cán bộ';
      return <span><strong>{u}</strong> tiếp nhận xử lý ticket</span>;
    }
    case 'TRANSFERRED': {
      const from = ov?.assignedGroupName ? String(ov.assignedGroupName) : 'Nhóm cũ';
      const to   = nv?.assignedGroupName ? String(nv.assignedGroupName) : 'Nhóm mới';
      return <span>Chuyển từ nhóm <strong>{from}</strong> → <strong className="text-violet-700">{to}</strong></span>;
    }
    case 'SLA_BREACHED':
      return <span className="text-red-600 font-medium">Vi phạm SLA — tự động leo thang</span>;
    case 'SLA_WARNING':
      return <span className="text-amber-600 font-medium">Cảnh báo sắp vi phạm SLA</span>;
    default:
      return <span>{action}</span>;
  }
}

function ActivityItem({ log, isLast }: { log: AuditLogRecord; isLast: boolean }) {
  const action = String(log.action ?? '');
  const cfg = ACTION_ICON[action] ?? { icon: '•', cls: 'bg-gray-100 text-gray-500' };
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center shrink-0">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${cfg.cls}`}>{cfg.icon}</div>
        {!isLast && <div className="w-px flex-1 bg-border/60 mt-1 min-h-[16px]" />}
      </div>
      <div className={`flex-1 min-w-0 ${isLast ? '' : 'pb-4'}`}>
        <div className="flex items-baseline justify-between gap-2 mb-0.5">
          <span className="text-sm font-semibold">{!log.actor?.fullName ? '⚙ Hệ thống' : log.actor.fullName}</span>
          {log.createdAt && (
            <span className="text-xs text-muted-foreground shrink-0">
              {format(new Date(log.createdAt), 'dd/MM HH:mm')} · {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true, locale: vi })}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{buildDesc(log)}</p>
        {log.note && (
          <div className="mt-1.5 pl-3 border-l-2 border-muted rounded-sm">
            <p className="text-sm text-foreground/75 italic whitespace-pre-wrap">{log.note}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Transfer Group Modal ─────────────────────────────────────────────────────

function TransferModal({
  currentGroupId,
  groups,
  isPending,
  onClose,
  onConfirm,
}: {
  currentGroupId?: string;
  groups: { id: string; name: string }[];
  isPending: boolean;
  onClose: () => void;
  onConfirm: (data: { groupId: string; note?: string }) => void;
}) {
  const [groupId, setGroupId] = useState(currentGroupId ?? '');
  const [note, setNote] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center">
            <ArrowRightLeft className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Chuyển nhóm xử lý</h2>
            <p className="text-xs text-muted-foreground">Chuyển ticket sang nhóm khác để tiếp tục xử lý</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 block">
              Nhóm nhận
            </label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full h-9 rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">-- Chọn nhóm xử lý --</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id} disabled={g.id === currentGroupId}>
                  {g.name}{g.id === currentGroupId ? ' (hiện tại)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 block">
              Lý do chuyển nhóm
            </label>
            <Textarea
              placeholder="Ví dụ: Lỗi thuộc hệ thống mạng, cần nhóm Network xử lý..."
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-xl resize-none"
            />
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button
            size="sm"
            className="bg-violet-600 hover:bg-violet-700 text-white gap-1.5 rounded-lg"
            onClick={() => { if (groupId) onConfirm({ groupId, note: note.trim() || undefined }); }}
            disabled={isPending || !groupId || groupId === currentGroupId}
          >
            <ArrowRightLeft className="h-3.5 w-3.5" /> Xác nhận chuyển
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Tabs ────────────────────────────────────────────────────────────────────

type Tab = 'detail' | 'resolution' | 'attachments' | 'comments' | 'activity';

const INCIDENT_STEPS = [
  { n: 1, label: 'Khởi tạo' },
  { n: 2, label: 'Tiếp nhận' },
  { n: 3, label: 'Xử lý' },
  { n: 4, label: 'Kết thúc' },
];

function getIncidentCurrentStep(status: string): number {
  if (status === 'NEW') return 1;
  if (status === 'IN_PROGRESS') return 2;
  if (['PENDING', 'ESCALATED'].includes(status)) return 3;
  if (['RESOLVED', 'CLOSED'].includes(status)) return 4;
  return 1;
}

function WorkflowStepBar({ current = 1 }: { current?: number }) {
  return (
    <div className="flex items-center flex-1">
      {INCIDENT_STEPS.map((step, idx) => (
        <div key={step.n} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
              step.n === current
                ? 'bg-primary border-primary text-white shadow-sm ring-2 ring-primary/20'
                : step.n < current
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step.n}
            </div>
            <span className={`text-[10px] whitespace-nowrap font-semibold tracking-wide ${
              step.n === current ? 'text-primary' : step.n < current ? 'text-emerald-600' : 'text-slate-400'
            }`}>
              {step.label}
            </span>
          </div>
          {idx < INCIDENT_STEPS.length - 1 && (
            <div className={`flex-1 h-px mx-2 mb-4 ${step.n < current ? 'bg-emerald-400' : 'bg-slate-200'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function IncidentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: incident, isLoading } = useIncident(id);
  const { data: availableActions = [] } = useAvailableActions(id);
  const canComment = usePermission('incident', 'comment');
  const currentUser = useAuthStore((s) => s.user);

  const transitionMutation  = useTransitionIncident(id);
  const resolveMutation     = useResolveIncident(id);
  const takeMutation        = useTakeIncident(id);
  const transferMutation    = useTransferGroup(id);
  const addCommentMutation  = useAddIncidentComment(id);
  const uploadMutation      = useUploadAttachment(id);
  const deleteAttachmentMutation = useDeleteAttachment(id);
  const fileInputRef        = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab]           = useState<Tab>('detail');
  const [showResolveModal, setResolveModal] = useState(false);
  const [showTransferModal, setTransferModal] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [comment, setComment]               = useState('');

  const { data: auditLogs = [], isLoading: auditLoading } = useIncidentAuditLog(id);

  // Lay danh sach nhom de hien thi trong modal chuyen nhom
  const { data: groupsRes } = useQuery({
    queryKey: ['assignment-groups'],
    queryFn: () => api.get<{ data: { id: string; name: string }[] }>('/assignment-groups').then((r) => r.data.data ?? []),
    enabled: showTransferModal,
  });
  const { data: lookups = [] } = useQuery({
    queryKey: ['admin', 'lookup-values'],
    queryFn: () => api.get<{ data: LookupValue[] }>('/admin/lookup-values').then((r) => r.data.data ?? []),
  });
  const allGroups = groupsRes ?? [];

  const getLookupLabel = (groupCode: string, code?: string | null) => {
    if (!code) return '—';
    return lookups.find((l) => l.groupCode === groupCode && l.code === code)?.label ?? code;
  };

  const handleResolve = useCallback(async () => {
    if (!resolutionNote.trim()) { toast.error('Vui lòng nhập kết quả xử lý'); return; }
    await resolveMutation.mutateAsync(resolutionNote);
    setResolveModal(false);
    setResolutionNote('');
  }, [resolutionNote, resolveMutation]);

  const handleAddComment = useCallback(async () => {
    if (!comment.trim()) return;
    await addCommentMutation.mutateAsync({ content: comment });
    setComment('');
  }, [comment, addCommentMutation]);

  if (isLoading) {
    return (
      <div className="space-y-3 p-6">
        <Skeleton className="h-8 w-80 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="col-span-2 h-[400px] rounded-2xl" />
          <Skeleton className="h-[400px] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Sự cố không tồn tại</p>
        <LinkButton href="/incidents" className="mt-4">Quay lại</LinkButton>
      </div>
    );
  }

  const isClosed = ['RESOLVED', 'CLOSED'].includes(incident.status);
  const currentStep = getIncidentCurrentStep(incident.status);
  const creator = incident.creator as {
    fullName: string; email?: string;
    orgUnit?: { name: string; code: string } | null;
  } | undefined;

  // Chi dung de hien thi badge "Ban" ben canh ten nguoi duoc phan cong
  const isAssignedUser = incident.assignedUserId === currentUser?.id;
  const isGroupMember = incident.assignedGroup?.members?.some(
    (m) => m.userId === currentUser?.id,
  ) ?? false;
  const TABS: { key: Tab; label: string; icon: React.ReactNode; count?: number; highlight?: boolean }[] = [
    { key: 'detail',      label: 'Chi tiết yêu cầu',  icon: <Info className="h-3.5 w-3.5" /> },
    ...(incident.resolutionNote ? [{
      key: 'resolution' as Tab,
      label: 'Kết quả xử lý',
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      highlight: true,
    }] : []),
    { key: 'attachments', label: 'Đính kèm',           icon: <Paperclip className="h-3.5 w-3.5" />, count: incident.attachments?.length ?? 0 },
    { key: 'comments',    label: 'Bình luận',           icon: <MessageSquare className="h-3.5 w-3.5" />, count: incident.comments?.length ?? 0 },
    { key: 'activity',    label: 'Lịch sử',             icon: <History className="h-3.5 w-3.5" />, count: auditLogs.length },
  ];

  return (
    <div className="flex flex-col h-full -m-6">

      {/* ══ Action bar — buttons duoc render tu available-actions API ══ */}
      <div className="bg-background/80 backdrop-blur-sm border-b px-6 py-2.5 flex items-center gap-2 flex-wrap shrink-0 sticky top-0 z-10">
        <LinkButton href="/incidents" variant="ghost" size="sm" className="h-8 text-xs gap-1.5 rounded-lg">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại
        </LinkButton>
        <div className="w-px h-5 bg-border mx-1" />

        {availableActions.map((action, actionIdx) => {
          const cfg = getActionButtonCfg(action, incident.status);
          const Icon = cfg.icon;
          const isPending = transitionMutation.isPending || takeMutation.isPending;

          const handleClick = () => {
            if (action.type === 'TAKE') {
              takeMutation.mutate(undefined);
            } else if (action.type === 'TRANSFER') {
              setTransferModal(true);
            } else if (cfg.needsModal) {
              setResolveModal(true);
            } else {
              transitionMutation.mutate({ toStatus: action.toStatus ?? '' });
            }
          };

          return (
            <Button
              key={`${action.type}-${action.toStatus ?? 'ctx'}-${actionIdx}`}
              size="sm"
              variant="outline"
              className={`h-8 text-xs gap-1.5 rounded-lg ${VARIANT_CLS[cfg.variant]}`}
              onClick={handleClick}
              disabled={isPending && action.type !== 'TRANSFER'}
            >
              <Icon className="h-3.5 w-3.5" />
              {cfg.label}
            </Button>
          );
        })}
      </div>

      {/* ══ Workflow header (giong man khoi tao) ══════════════════════════════ */}
      <div className="bg-white border-b px-6 py-3 flex items-center gap-6 shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-500 flex items-center justify-center ring-2 ring-orange-100">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Sự cố {incident.ticketNo}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-400" />
              <p className="text-[11px] text-slate-500">
                Trạng thái: <span className="font-semibold text-slate-700">{incident.status}</span>
              </p>
            </div>
          </div>
        </div>
        <div className="w-px h-10 bg-slate-100 shrink-0" />
        <div className="flex-1 px-2">
          <WorkflowStepBar current={currentStep} />
        </div>
      </div>

      {/* ══ Header ════════════════════════════════════════════════════ */}
      <div className="px-6 pt-4 pb-0 shrink-0">
        <div className="flex items-start gap-3 flex-wrap mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <code className="text-xs font-mono bg-muted px-2 py-0.5 rounded-md text-muted-foreground">
                {incident.ticketNo}
              </code>
              <StatusBadge status={incident.status} />
              <PriorityBadge priority={incident.priorityCode} />
            </div>
            <h1 className="text-lg font-semibold text-foreground leading-snug">{incident.title}</h1>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="flex border-b -mx-0">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 -mb-px transition-all ${
                activeTab === tab.key
                  ? tab.highlight
                    ? 'border-emerald-500 text-emerald-700'
                    : 'border-primary text-primary'
                  : tab.highlight
                    ? 'border-transparent text-emerald-600 hover:text-emerald-700'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.count !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full min-w-[18px] text-center font-semibold ${
                  activeTab === tab.key ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ══ Tab content ═══════════════════════════════════════════════ */}
      <div className="flex-1 overflow-auto px-6 py-5">

        {/* ── Chi tiết ──────────────────────────────────────────────── */}
        {activeTab === 'detail' && (
          <div className="grid grid-cols-5 gap-5">

            {/* Left 3/5 */}
            <div className="col-span-3 space-y-5">
              {/* Thông tin chung */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Thông tin chung" icon={<Info className="h-3.5 w-3.5" />} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Mã yêu cầu" value={
                    <span className="font-mono font-bold text-primary">{incident.ticketNo}</span>
                  } />
                  <Field label="Chi nhánh người tạo" value={
                    creator?.orgUnit
                      ? <><Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><span>{creator.orgUnit.name}</span></>
                      : null
                  } />
                  <Field label="Ngày tạo" value={
                    <><Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{format(new Date(incident.createdAt), 'dd/MM/yyyy HH:mm')}</span></>
                  } />
                  <Field label="Người tạo" value={
                    <><User className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><span>{creator?.fullName}</span></>
                  } />
                  <Field label="Danh mục" value={getLookupLabel('CATEGORY', incident.categoryCode)} />
                  <Field label="Mức ưu tiên" value={<PriorityBadge priority={incident.priorityCode} />} />
                  <Field label="Mức độ ảnh hưởng" value={getLookupLabel('IMPACT_LEVEL', incident.impactCode)} />
                  <Field label="Mức độ khẩn cấp" value={getLookupLabel('URGENCY_LEVEL', incident.urgencyCode)} />
                </div>
              </div>

              {/* Mô tả */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Mô tả sự cố" icon={<Info className="h-3.5 w-3.5" />} />
                <FieldArea label="" value={incident.description} />
              </div>

              {/* Hint khi da giai quyet — click sang tab ket qua */}
              {incident.resolutionNote && (
                <button
                  onClick={() => setActiveTab('resolution')}
                  className="w-full flex items-center gap-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-left hover:bg-emerald-100 transition-colors group"
                >
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-emerald-800">Đã có kết quả xử lý</p>
                    <p className="text-xs text-emerald-600 truncate">{incident.resolutionNote}</p>
                  </div>
                  <span className="text-xs text-emerald-600 group-hover:underline shrink-0">Xem chi tiết →</span>
                </button>
              )}
            </div>

            {/* Right 2/5 */}
            <div className="col-span-2 space-y-5">
              {/* SLA Widget — standalone */}
              <SlaWidget
                createdAt={incident.createdAt}
                slaResponseDue={incident.slaResponseDue}
                slaResolutionDue={incident.slaResolutionDue}
                slaBreachedAt={incident.slaBreachedAt}
                firstResponseAt={incident.firstResponseAt}
                resolvedAt={incident.resolvedAt}
                closedAt={incident.closedAt}
                isClosed={isClosed}
              />

              {/* Người xử lý */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Người xử lý" icon={<Users className="h-3.5 w-3.5" />} />
                <div className="space-y-3">
                  {/* Nhóm xử lý */}
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Nhóm tiếp nhận</p>
                    {incident.assignedGroup ? (
                      <div className="flex items-center gap-2 p-2.5 bg-blue-50 rounded-xl border border-blue-100">
                        <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                          <Users className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-blue-900">{incident.assignedGroup.name}</p>
                          <p className="text-[10px] text-blue-500">{incident.assignedGroup.members?.length ?? 0} thành viên</p>
                        </div>
                      </div>
                    ) : (
                      <div className="px-2.5 py-2 rounded-xl border border-dashed text-xs text-muted-foreground">
                        Chưa phân công nhóm
                      </div>
                    )}
                  </div>

                  {/* Cán bộ xử lý */}
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Cán bộ xử lý</p>
                    {incident.assignedUser ? (
                      <div className="flex items-center gap-2 p-2.5 bg-violet-50 rounded-xl border border-violet-100">
                        <div className="w-7 h-7 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center shrink-0 text-xs font-bold">
                          {incident.assignedUser.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-violet-900">{incident.assignedUser.fullName}</p>
                          {incident.assignedUser.email && (
                            <p className="text-[10px] text-violet-500">{incident.assignedUser.email}</p>
                          )}
                        </div>
                        {isAssignedUser && (
                          <span className="ml-auto text-[10px] bg-violet-100 text-violet-600 border border-violet-200 px-1.5 py-0.5 rounded-full">Bạn</span>
                        )}
                      </div>
                    ) : (
                      <div className="px-2.5 py-2 rounded-xl border border-dashed text-xs text-muted-foreground flex items-center gap-2">
                        <User className="h-3 w-3" />
                        Chưa có cán bộ xử lý
                      </div>
                    )}
                  </div>

                  <div className="h-px bg-border/50" />
                  <Field label="Cập nhật lần cuối" value={format(new Date(incident.updatedAt), 'dd/MM/yyyy HH:mm')} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Kết quả xử lý ────────────────────────────────────────── */}
        {activeTab === 'resolution' && (
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Header trạng thái */}
            <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">Sự cố đã được giải quyết</p>
                <p className="text-xs text-emerald-600">
                  {incident.resolvedAt
                    ? `Giải quyết lúc ${format(new Date(incident.resolvedAt), 'HH:mm, dd/MM/yyyy')}`
                    : 'Đang chờ xác nhận'}
                  {incident.assignedUser?.fullName && ` · bởi ${incident.assignedUser.fullName}`}
                </p>
              </div>
              {incident.closedAt && (
                <span className="ml-auto text-xs bg-gray-100 text-gray-600 border border-gray-200 px-2 py-1 rounded-full">
                  Đã đóng {format(new Date(incident.closedAt), 'dd/MM/yyyy')}
                </span>
              )}
            </div>

            {/* Nội dung kết quả */}
            <div className="bg-white rounded-2xl border shadow-sm p-5">
              <SectionTitle title="Kết quả xử lý" icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />} />
              <div className="px-4 py-3.5 text-sm rounded-xl border border-emerald-100 bg-emerald-50/50 min-h-[120px] whitespace-pre-wrap leading-relaxed text-foreground/90">
                {incident.resolutionNote ?? <span className="text-muted-foreground/50">Chưa có ghi chú</span>}
              </div>
            </div>

            {/* Timeline giải quyết */}
            <div className="bg-white rounded-2xl border shadow-sm p-5">
              <SectionTitle title="Thời gian xử lý" icon={<Clock className="h-3.5 w-3.5" />} />
              <div className="space-y-3">
                <SlaRow icon={<Clock className="h-3.5 w-3.5" />} label="Tạo ticket" value={format(new Date(incident.createdAt), 'HH:mm, dd/MM/yyyy')} />
                {incident.firstResponseAt && (
                  <SlaRow icon={<CheckCircle className="h-3.5 w-3.5" />} label="Phản hồi lần đầu" value={format(new Date(incident.firstResponseAt), 'HH:mm, dd/MM/yyyy')} highlight="green" />
                )}
                {incident.resolvedAt && (
                  <SlaRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Giải quyết" value={format(new Date(incident.resolvedAt), 'HH:mm, dd/MM/yyyy')} highlight="green" />
                )}
                {incident.closedAt && (
                  <SlaRow icon={<XCircle className="h-3.5 w-3.5" />} label="Đóng ticket" value={format(new Date(incident.closedAt), 'HH:mm, dd/MM/yyyy')} highlight="blue" />
                )}
                {incident.slaBreachedAt && (
                  <SlaRow icon={<AlertTriangle className="h-3.5 w-3.5" />} label="Vi phạm SLA lúc" value={format(new Date(incident.slaBreachedAt), 'HH:mm, dd/MM/yyyy')} highlight="red" />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Bình luận ─────────────────────────────────────────────── */}
        {activeTab === 'comments' && (
          <div className="max-w-2xl mx-auto space-y-4">
            {incident.comments?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground bg-white rounded-2xl border">
                <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Chưa có bình luận nào</p>
              </div>
            )}
            {incident.comments?.map((c) => (
              <div key={c.id} className="flex gap-3 bg-white rounded-2xl border shadow-sm p-4">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold shrink-0">
                  {c.user.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                    <span className="text-sm font-semibold">{c.user.fullName}</span>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(c.createdAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
                    </span>
                    {c.isInternal && (
                      <span className="text-[10px] bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full">Nội bộ</span>
                    )}
                  </div>
                  <p className="text-sm text-foreground/85 whitespace-pre-wrap">{c.content}</p>
                </div>
              </div>
            ))}

            {canComment && !isClosed && (
              <div className="bg-white rounded-2xl border shadow-sm p-4 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Thêm bình luận</p>
                <Textarea
                  placeholder="Nhập nội dung, yêu cầu bổ sung thông tin, tiến độ xử lý..."
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="rounded-xl resize-none"
                />
                <div className="flex justify-end">
                  <Button size="sm" onClick={handleAddComment}
                    disabled={addCommentMutation.isPending || !comment.trim()}
                    className="gap-1.5 rounded-lg"
                  >
                    <Save className="h-3.5 w-3.5" /> Gửi bình luận
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Lịch sử ───────────────────────────────────────────────── */}
        {activeTab === 'activity' && (
          <div className="max-w-2xl mx-auto">
            {auditLoading && (
              <div className="space-y-3">
                {[1,2,3,4].map((i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
              </div>
            )}
            {!auditLoading && auditLogs.length === 0 && (
              <div className="text-center py-16 text-muted-foreground bg-white rounded-2xl border">
                <History className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Chưa có lịch sử cập nhật</p>
              </div>
            )}
            {!auditLoading && auditLogs.length > 0 && (
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <p className="text-xs text-muted-foreground mb-5 font-medium">{auditLogs.length} hoạt động</p>
                {auditLogs.map((log, idx) => (
                  <ActivityItem key={String(log.id ?? idx)} log={log} isLast={idx === auditLogs.length - 1} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Đính kèm ──────────────────────────────────────────────── */}
        {activeTab === 'attachments' && (
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Upload area — chỉ hiện khi ticket chưa đóng và có quyền comment */}
            {!isClosed && canComment && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      uploadMutation.mutate(file, {
                        onSettled: () => { if (fileInputRef.current) fileInputRef.current.value = ''; },
                      });
                    }
                  }}
                />
                <div
                  className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer
                    ${uploadMutation.isPending
                      ? 'border-blue-300 bg-blue-50'
                      : 'border-muted-foreground/25 bg-white hover:border-primary/40 hover:bg-primary/5'
                    }`}
                  onClick={() => !uploadMutation.isPending && fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file && !uploadMutation.isPending) uploadMutation.mutate(file);
                  }}
                >
                  {uploadMutation.isPending ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <p className="text-sm text-blue-600 font-medium">Đang tải lên...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm font-medium text-foreground">Kéo thả file vào đây hoặc click để chọn</p>
                      <p className="text-xs text-muted-foreground">PDF, Word, Excel, ảnh, ZIP — tối đa 10 MB</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Danh sách file */}
            {!incident.attachments?.length ? (
              <div className="text-center py-12 text-muted-foreground bg-white rounded-2xl border">
                <Paperclip className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">Chưa có tài liệu đính kèm</p>
              </div>
            ) : (
              <div className="space-y-2">
                {incident.attachments.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 p-3.5 bg-white rounded-xl border shadow-sm hover:shadow-md transition-shadow group">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-muted">
                      <AttachmentIcon mimeType={a.mimeType} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.fileName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(a.fileSize)}
                        {a.createdAt && <> · {format(new Date(a.createdAt), 'dd/MM/yyyy HH:mm')}</>}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-primary"
                        onClick={() => void incidentApi.downloadAttachment(id, a.id, a.fileName)}
                        title="Tải xuống"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      {!isClosed && canComment && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                          disabled={deleteAttachmentMutation.isPending}
                          title="Xóa file"
                          onClick={() => {
                            if (!window.confirm(`Xóa file "${a.fileName}"?`)) return;
                            deleteAttachmentMutation.mutate(a.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ══ Transfer group modal ══════════════════════════════════════ */}
      {showTransferModal && (
        <TransferModal
          currentGroupId={incident.assignedGroupId ?? undefined}
          groups={allGroups}
          isPending={transferMutation.isPending}
          onClose={() => setTransferModal(false)}
          onConfirm={({ groupId, note }) => {
            transferMutation.mutate({ groupId, note }, { onSuccess: () => setTransferModal(false) });
          }}
        />
      )}

      {/* ══ Resolve modal ═════════════════════════════════════════════ */}
      {showResolveModal && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Giải quyết sự cố</h2>
                <p className="text-xs text-muted-foreground">{incident.ticketNo}</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Nhập kết quả xử lý, nguyên nhân và cách khắc phục.
            </p>
            <Textarea
              placeholder="Mô tả chi tiết kết quả xử lý..."
              rows={5}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              className="rounded-xl resize-none"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" className="rounded-lg" onClick={() => setResolveModal(false)}>Huỷ</Button>
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-lg"
                onClick={handleResolve}
                disabled={resolveMutation.isPending}
              >
                <CheckCircle className="h-3.5 w-3.5" /> Xác nhận giải quyết
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
