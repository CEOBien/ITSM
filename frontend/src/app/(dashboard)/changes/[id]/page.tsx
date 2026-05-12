'use client';

export const dynamic = 'force-dynamic';

import { use, useState, useCallback } from 'react';
import {
  useChange, useSubmitChange, useVoteChange,
  useImplementChange, useCompleteChange,
  useAddChangeComment, useChangeAuditLog, useChangeAvailableActions,
} from '@/hooks/useChanges';
import { usePermission } from '@/hooks/usePermission';
import { useAuthStore } from '@/stores/authStore';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft, CheckCircle, XCircle, Clock, Info,
  MessageSquare, History, Paperclip, Send, Users,
  User, Building2, CalendarClock, Save, CheckCircle2,
  AlertTriangle, PlayCircle, ClipboardList, ShieldAlert,
} from 'lucide-react';
import { LinkButton } from '@/components/ui/link-button';
import { format, formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { toast } from 'sonner';

// ─── Labels ──────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  STANDARD: 'Tiêu chuẩn', NORMAL: 'Thông thường', EMERGENCY: 'Khẩn cấp',
};
const RISK_LABELS: Record<string, string> = {
  LOW: 'Thấp', MEDIUM: 'Trung bình', HIGH: 'Cao', CRITICAL: 'Rất cao',
};
const STATUS_DISPLAY: Record<string, string> = {
  DRAFT: 'Nháp', SUBMITTED: 'Chờ duyệt', APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối', SCHEDULED: 'Đã lên lịch',
  IMPLEMENTING: 'Đang triển khai', COMPLETED: 'Hoàn thành', CANCELLED: 'Huỷ',
};

// ─── Shared UI components ─────────────────────────────────────────────────────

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

function FieldArea({ label, value }: { label: string; value: string | null | undefined }) {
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

// ─── Status timeline ──────────────────────────────────────────────────────────

const WORKFLOW_STEPS = [
  { status: 'DRAFT',        label: 'Nháp',            icon: '📝' },
  { status: 'SUBMITTED',    label: 'Chờ duyệt',       icon: '📤' },
  { status: 'APPROVED',     label: 'Đã phê duyệt',    icon: '✅' },
  { status: 'SCHEDULED',    label: 'Lên lịch',         icon: '📅' },
  { status: 'IMPLEMENTING', label: 'Triển khai',       icon: '⚙️' },
  { status: 'COMPLETED',    label: 'Hoàn thành',       icon: '🎉' },
];
const TERMINAL_NEGATIVE = ['REJECTED', 'CANCELLED'];

function StatusTimeline({ currentStatus }: { currentStatus: string }) {
  if (TERMINAL_NEGATIVE.includes(currentStatus)) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
        <XCircle className="h-4 w-4" />
        {STATUS_DISPLAY[currentStatus] ?? currentStatus}
      </div>
    );
  }
  const currentIdx = WORKFLOW_STEPS.findIndex((s) => s.status === currentStatus);
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {WORKFLOW_STEPS.map((step, idx) => {
        const done   = idx < currentIdx;
        const active = idx === currentIdx;
        return (
          <div key={step.status} className="flex items-center gap-1">
            <div className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full border transition-all ${
              active  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
              : done  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-muted/40 text-muted-foreground border-transparent'
            }`}>
              <span>{step.icon}</span>
              <span>{step.label}</span>
            </div>
            {idx < WORKFLOW_STEPS.length - 1 && (
              <div className={`w-3 h-px ${done ? 'bg-emerald-300' : 'bg-border'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Activity ─────────────────────────────────────────────────────────────────

const ACTION_ICON: Record<string, { icon: string; cls: string }> = {
  CREATED:        { icon: '✦', cls: 'bg-blue-100 text-blue-700' },
  STATUS_CHANGED: { icon: '↔', cls: 'bg-purple-100 text-purple-700' },
  SUBMITTED:      { icon: '📤', cls: 'bg-sky-100 text-sky-700' },
  APPROVED:       { icon: '✅', cls: 'bg-emerald-100 text-emerald-700' },
  REJECTED:       { icon: '❌', cls: 'bg-red-100 text-red-700' },
  SCHEDULED:      { icon: '📅', cls: 'bg-violet-100 text-violet-700' },
  IMPLEMENTING:   { icon: '⚙', cls: 'bg-amber-100 text-amber-700' },
  COMPLETED:      { icon: '🎉', cls: 'bg-green-100 text-green-700' },
  COMMENTED:      { icon: '💬', cls: 'bg-slate-100 text-slate-700' },
  VOTED:          { icon: '🗳', cls: 'bg-indigo-100 text-indigo-700' },
};

type AuditLog = {
  id?: string; action?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  note?: string | null;
  actor?: { fullName?: string } | null;
  createdAt?: string;
};

function buildChangeDesc(log: AuditLog): React.ReactNode {
  const { action, oldValue: ov = {}, newValue: nv = {} } = log;
  switch (action) {
    case 'CREATED':        return <span>Yêu cầu thay đổi được tạo</span>;
    case 'STATUS_CHANGED': {
      const from = ov?.status ? (STATUS_DISPLAY[String(ov.status)] ?? String(ov.status)) : '?';
      const to   = nv?.status ? (STATUS_DISPLAY[String(nv.status)] ?? String(nv.status)) : '?';
      return <span>Trạng thái: <strong className="text-muted-foreground">{from}</strong> → <strong>{to}</strong></span>;
    }
    case 'SUBMITTED':      return <span>Đã gửi yêu cầu để phê duyệt</span>;
    case 'APPROVED':       return <span className="text-emerald-700 font-medium">Phê duyệt yêu cầu thay đổi</span>;
    case 'REJECTED':       return <span className="text-red-600 font-medium">Từ chối yêu cầu thay đổi</span>;
    case 'SCHEDULED':      return <span>Đã lên lịch triển khai{nv?.scheduledAt ? <> vào <strong>{format(new Date(String(nv.scheduledAt)), 'dd/MM/yyyy HH:mm')}</strong></> : ''}</span>;
    case 'IMPLEMENTING':   return <span>Bắt đầu triển khai</span>;
    case 'COMPLETED':      return <span className="text-emerald-700 font-medium">Hoàn thành triển khai</span>;
    case 'VOTED': {
      const vote = nv?.vote ? String(nv.vote) : '?';
      return <span>Bỏ phiếu: <strong className={vote === 'APPROVE' ? 'text-emerald-700' : 'text-red-600'}>{vote === 'APPROVE' ? 'Đồng ý' : 'Từ chối'}</strong></span>;
    }
    case 'COMMENTED':      return <span>Thêm bình luận</span>;
    default:               return <span>{action}</span>;
  }
}

function ActivityItem({ log, isLast }: { log: AuditLog; isLast: boolean }) {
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
        <p className="text-sm text-muted-foreground">{buildChangeDesc(log)}</p>
        {log.note && (
          <div className="mt-1.5 pl-3 border-l-2 border-muted rounded-sm">
            <p className="text-sm text-foreground/75 italic whitespace-pre-wrap">{log.note}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Vote modal ───────────────────────────────────────────────────────────────

function VoteModal({
  vote, onConfirm, onClose, isPending,
}: {
  vote: 'APPROVE' | 'REJECT';
  onConfirm: (comment?: string) => void;
  onClose: () => void;
  isPending: boolean;
}) {
  const [comment, setComment] = useState('');
  const isApprove = vote === 'APPROVE';
  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isApprove ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
            {isApprove ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          </div>
          <h2 className="font-semibold">{isApprove ? 'Phê duyệt yêu cầu thay đổi' : 'Từ chối yêu cầu thay đổi'}</h2>
        </div>
        <Textarea
          placeholder={isApprove ? 'Ghi chú phê duyệt (không bắt buộc)' : 'Lý do từ chối...'}
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="rounded-xl resize-none"
          autoFocus
        />
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button size="sm" className={`rounded-lg gap-1.5 ${isApprove ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}`}
            onClick={() => onConfirm(comment || undefined)}
            disabled={isPending}
          >
            {isApprove ? <><CheckCircle className="h-3.5 w-3.5" /> Xác nhận phê duyệt</> : <><XCircle className="h-3.5 w-3.5" /> Xác nhận từ chối</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Complete modal ───────────────────────────────────────────────────────────

function CompleteModal({
  crNo, onConfirm, onClose, isPending,
}: {
  crNo: string; onConfirm: (note?: string) => void;
  onClose: () => void; isPending: boolean;
}) {
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-semibold">Hoàn thành triển khai</h2>
            <p className="text-xs text-muted-foreground">{crNo}</p>
          </div>
        </div>
        <Textarea placeholder="Ghi chú kết quả triển khai (không bắt buộc)..." rows={4}
          value={note} onChange={(e) => setNote(e.target.value)}
          className="rounded-xl resize-none" autoFocus
        />
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-lg"
            onClick={() => onConfirm(note || undefined)} disabled={isPending}
          >
            <CheckCircle className="h-3.5 w-3.5" /> Xác nhận hoàn thành
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Types ─────────────────────────────────────────────────────────────────

type Tab = 'detail' | 'approvals' | 'comments' | 'activity';

// ─── Page ────────────────────────────────────────────────────────────────────

export default function ChangeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: change, isLoading } = useChange(id);
  const currentUser = useAuthStore((s) => s.user);

  const canComment = usePermission('change', 'comment');

  const submitMutation   = useSubmitChange(id);
  const voteMutation     = useVoteChange(id);
  const implementMutation = useImplementChange(id);
  const completeMutation  = useCompleteChange(id);
  const addCommentMutation = useAddChangeComment(id);

  const [activeTab, setActiveTab]       = useState<Tab>('detail');
  const [voteModal, setVoteModal]       = useState<'APPROVE' | 'REJECT' | null>(null);
  const [showComplete, setShowComplete] = useState(false);
  const [comment, setComment]           = useState('');

  const { data: auditLogsRaw = [], isLoading: auditLoading } = useChangeAuditLog(id);
  const { data: availableActions = [] } = useChangeAvailableActions(id);
  const auditLogs = auditLogsRaw as AuditLog[];

  const handleAddComment = useCallback(async () => {
    if (!comment.trim()) return;
    await addCommentMutation.mutateAsync(comment);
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

  if (!change) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <p>Yêu cầu thay đổi không tồn tại</p>
        <LinkButton href="/changes" className="mt-4">Quay lại</LinkButton>
      </div>
    );
  }

  const isClosed    = ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(change.status);
  const approvedCnt = change.approvals?.filter((a) => a.vote === 'APPROVE').length ?? 0;
  const rejectedCnt = change.approvals?.filter((a) => a.vote === 'REJECT').length ?? 0;
  const pendingCnt  = change.approvals?.filter((a) => !a.vote).length ?? 0;
  const hasVotedByCurrentUser = change.approvals?.some(
    (a) => a.userId === currentUser?.id && !!a.vote,
  ) ?? false;

  const TABS: { key: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'detail',    label: 'Chi tiết yêu cầu',  icon: <Info className="h-3.5 w-3.5" /> },
    { key: 'approvals', label: 'Phê duyệt CAB',      icon: <Users className="h-3.5 w-3.5" />, count: change.approvals?.length ?? 0 },
    { key: 'comments',  label: 'Bình luận',          icon: <MessageSquare className="h-3.5 w-3.5" />, count: change.comments?.length ?? 0 },
    { key: 'activity',  label: 'Lịch sử',            icon: <History className="h-3.5 w-3.5" />, count: auditLogs.length },
  ];

  const riskColor = change.riskLevel === 'HIGH' || change.riskLevel === 'CRITICAL'
    ? 'text-red-600 font-semibold'
    : change.riskLevel === 'MEDIUM' ? 'text-amber-600 font-semibold' : 'text-emerald-700';

  return (
    <div className="flex flex-col h-full -m-6">

      {/* ══ Action bar ════════════════════════════════════════════════ */}
      <div className="bg-background/80 backdrop-blur-sm border-b px-6 py-2.5 flex items-center gap-2 flex-wrap shrink-0 sticky top-0 z-10">
        <LinkButton href="/changes" variant="ghost" size="sm" className="h-8 text-xs gap-1.5 rounded-lg">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại
        </LinkButton>
        <div className="w-px h-5 bg-border mx-1" />

        {availableActions.some((a) => a.toStatus === 'SUBMITTED') && (
          <Button size="sm" variant="outline"
            className="h-8 text-xs gap-1.5 rounded-lg border-blue-200 text-blue-700 hover:bg-blue-50"
            onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending}
          >
            <Send className="h-3.5 w-3.5" /> Gửi phê duyệt
          </Button>
        )}
        {change.status === 'SUBMITTED' &&
          availableActions.some((a) => a.toStatus === 'APPROVED') &&
          availableActions.some((a) => a.toStatus === 'REJECTED') &&
          !hasVotedByCurrentUser && (
          <>
            <Button size="sm" variant="outline"
              className="h-8 text-xs gap-1.5 rounded-lg border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              onClick={() => setVoteModal('APPROVE')}
            >
              <CheckCircle className="h-3.5 w-3.5" /> Phê duyệt
            </Button>
            <Button size="sm" variant="outline"
              className="h-8 text-xs gap-1.5 rounded-lg border-red-200 text-red-600 hover:bg-red-50"
              onClick={() => setVoteModal('REJECT')}
            >
              <XCircle className="h-3.5 w-3.5" /> Từ chối
            </Button>
          </>
        )}
        {availableActions.some((a) => a.toStatus === 'IMPLEMENTING') && (
          <Button size="sm" variant="outline"
            className="h-8 text-xs gap-1.5 rounded-lg border-violet-200 text-violet-700 hover:bg-violet-50"
            onClick={() => implementMutation.mutate()} disabled={implementMutation.isPending}
          >
            <PlayCircle className="h-3.5 w-3.5" /> Bắt đầu triển khai
          </Button>
        )}
        {availableActions.some((a) => a.toStatus === 'DONE') && (
          <Button size="sm" variant="outline"
            className="h-8 text-xs gap-1.5 rounded-lg border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            onClick={() => setShowComplete(true)}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn thành
          </Button>
        )}
      </div>

      {/* ══ Header ════════════════════════════════════════════════════ */}
      <div className="px-6 pt-4 pb-0 shrink-0">
        <div className="flex items-start gap-3 flex-wrap mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <code className="text-xs font-mono bg-muted px-2 py-0.5 rounded-md text-muted-foreground">
                {change.crNo}
              </code>
              <StatusBadge status={change.status} />
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                change.typeCode === 'EMERGENCY'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : change.typeCode === 'NORMAL'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
              }`}>
                {TYPE_LABELS[change.typeCode] ?? change.typeCode}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-foreground leading-snug mb-2">{change.title}</h1>
            <StatusTimeline currentStatus={change.status} />
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="flex border-b -mx-0 mt-3">
          {TABS.map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 -mb-px transition-all ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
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
                  <Field label="Mã CR" value={<span className="font-mono font-bold text-primary">{change.crNo}</span>} />
                  <Field label="Loại thay đổi" value={TYPE_LABELS[change.typeCode] ?? change.typeCode} />
                  <Field label="Ngày tạo" value={
                    <><Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{format(new Date(change.createdAt), 'dd/MM/yyyy HH:mm')}</span></>
                  } />
                  <Field label="Người tạo" value={
                    <><User className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><span>{change.creator?.fullName}</span></>
                  } />
                  {change.orgUnit && (
                    <Field label="Đơn vị" value={
                      <><Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><span>{change.orgUnit.name}</span></>
                    } />
                  )}
                  <Field label="Mức rủi ro" value={
                    <span className={riskColor}>{RISK_LABELS[change.riskLevel] ?? change.riskLevel}</span>
                  } />
                  {change.scheduledAt && (
                    <Field label="Lịch triển khai" value={
                      <><CalendarClock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>{format(new Date(change.scheduledAt), 'dd/MM/yyyy HH:mm')}</span></>
                    } />
                  )}
                  {change.submittedAt && (
                    <Field label="Ngày gửi duyệt" value={format(new Date(change.submittedAt), 'dd/MM/yyyy HH:mm')} />
                  )}
                </div>
              </div>

              {/* Mô tả */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Mô tả thay đổi" icon={<ClipboardList className="h-3.5 w-3.5" />} />
                <FieldArea label="" value={change.description} />
              </div>

              {/* Kế hoạch triển khai */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Kế hoạch triển khai" icon={<PlayCircle className="h-3.5 w-3.5" />} />
                <FieldArea label="" value={change.implementationPlan} />
              </div>

              {/* Kế hoạch rollback */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Kế hoạch rollback" icon={<AlertTriangle className="h-3.5 w-3.5" />} />
                <FieldArea label="" value={change.rollbackPlan} />
              </div>
            </div>

            {/* Right 2/5 */}
            <div className="col-span-2 space-y-5">

              {/* Trạng thái tiến trình */}
              <div className="bg-white rounded-2xl border shadow-sm p-5">
                <SectionTitle title="Tiến trình" icon={<Info className="h-3.5 w-3.5" />} />
                <div className="space-y-2">
                  {change.submittedAt && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1"><Send className="h-3 w-3" /> Gửi duyệt</span>
                      <span className="font-medium">{format(new Date(change.submittedAt), 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                  )}
                  {change.scheduledAt && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1"><CalendarClock className="h-3 w-3" /> Lịch triển khai</span>
                      <span className="font-medium text-violet-700">{format(new Date(change.scheduledAt), 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                  )}
                  {change.implementedAt && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1"><PlayCircle className="h-3 w-3" /> Bắt đầu triển khai</span>
                      <span className="font-medium">{format(new Date(change.implementedAt), 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                  )}
                  {change.completedAt && (
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Hoàn thành</span>
                      <span className="font-medium text-emerald-700">{format(new Date(change.completedAt), 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs pt-1 border-t">
                    <span className="text-muted-foreground">Cập nhật lần cuối</span>
                    <span className="font-medium">{format(new Date(change.updatedAt), 'dd/MM/yyyy HH:mm')}</span>
                  </div>
                </div>
              </div>

              {/* Kết quả bầu phiếu tóm tắt */}
              {(change.approvals?.length ?? 0) > 0 && (
                <div className="bg-white rounded-2xl border shadow-sm p-5">
                  <SectionTitle title="Kết quả bầu phiếu" icon={<ShieldAlert className="h-3.5 w-3.5" />} />
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="text-center py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="text-xl font-bold text-emerald-700">{approvedCnt}</p>
                      <p className="text-[10px] text-emerald-600 font-medium">Đồng ý</p>
                    </div>
                    <div className="text-center py-2 rounded-xl bg-red-50 border border-red-200">
                      <p className="text-xl font-bold text-red-600">{rejectedCnt}</p>
                      <p className="text-[10px] text-red-500 font-medium">Từ chối</p>
                    </div>
                    <div className="text-center py-2 rounded-xl bg-muted/40 border">
                      <p className="text-xl font-bold text-muted-foreground">{pendingCnt}</p>
                      <p className="text-[10px] text-muted-foreground font-medium">Chờ vote</p>
                    </div>
                  </div>
                  <button className="text-xs text-primary hover:underline w-full text-left"
                    onClick={() => setActiveTab('approvals')}>
                    Xem chi tiết bầu phiếu →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Phê duyệt CAB ─────────────────────────────────────────── */}
        {activeTab === 'approvals' && (
          <div className="max-w-2xl mx-auto space-y-3">
            {(change.approvals?.length ?? 0) === 0 && (
              <div className="text-center py-16 text-muted-foreground bg-white rounded-2xl border">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Chưa có phiếu phê duyệt</p>
              </div>
            )}

            {/* Tóm tắt */}
            {(change.approvals?.length ?? 0) > 0 && (
              <div className="grid grid-cols-3 gap-3 bg-white rounded-2xl border shadow-sm p-4">
                <div className="text-center py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-2xl font-bold text-emerald-700">{approvedCnt}</p>
                  <p className="text-xs text-emerald-600">Đồng ý</p>
                </div>
                <div className="text-center py-2 rounded-xl bg-red-50 border border-red-200">
                  <p className="text-2xl font-bold text-red-600">{rejectedCnt}</p>
                  <p className="text-xs text-red-500">Từ chối</p>
                </div>
                <div className="text-center py-2 rounded-xl bg-muted/40 border">
                  <p className="text-2xl font-bold text-muted-foreground">{pendingCnt}</p>
                  <p className="text-xs text-muted-foreground">Chờ vote</p>
                </div>
              </div>
            )}

            {change.approvals?.map((approval) => (
              <div key={approval.id} className="bg-white rounded-2xl border shadow-sm p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-white flex items-center justify-center text-sm font-bold shrink-0">
                  {approval.user.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <p className="font-semibold text-sm">{approval.user.fullName}</p>
                    {approval.vote ? (
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                        approval.vote === 'APPROVE'
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-red-100 text-red-600 border-red-200'
                      }`}>
                        {approval.vote === 'APPROVE' ? <><CheckCircle className="h-3 w-3" /> Phê duyệt</> : <><XCircle className="h-3 w-3" /> Từ chối</>}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground border rounded-full px-2.5 py-1">Chưa vote</span>
                    )}
                  </div>
                  {approval.votedAt && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {format(new Date(approval.votedAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
                    </p>
                  )}
                  {approval.comment && (
                    <div className="mt-2 pl-3 border-l-2 border-muted">
                      <p className="text-sm text-foreground/75 italic">{approval.comment}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Bình luận ─────────────────────────────────────────────── */}
        {activeTab === 'comments' && (
          <div className="max-w-2xl mx-auto space-y-4">
            {(change.comments?.length ?? 0) === 0 && (
              <div className="text-center py-16 text-muted-foreground bg-white rounded-2xl border">
                <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Chưa có bình luận nào</p>
              </div>
            )}
            {change.comments?.map((c) => (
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
                  </div>
                  <p className="text-sm text-foreground/85 whitespace-pre-wrap">{c.content}</p>
                </div>
              </div>
            ))}

            {canComment && !isClosed && (
              <div className="bg-white rounded-2xl border shadow-sm p-4 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Thêm bình luận</p>
                <Textarea placeholder="Nhập nội dung, tiến độ, vấn đề phát sinh..."
                  rows={4} value={comment}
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
      </div>

      {/* ══ Modals ════════════════════════════════════════════════════ */}
      {voteModal && (
        <VoteModal
          vote={voteModal}
          onClose={() => setVoteModal(null)}
          isPending={voteMutation.isPending}
          onConfirm={(comment) => {
            voteMutation.mutate(
              { vote: voteModal, comment },
              { onSuccess: () => setVoteModal(null) },
            );
          }}
        />
      )}
      {showComplete && (
        <CompleteModal
          crNo={change.crNo}
          onClose={() => setShowComplete(false)}
          isPending={completeMutation.isPending}
          onConfirm={(note) => {
            completeMutation.mutate(note, { onSuccess: () => setShowComplete(false) });
          }}
        />
      )}
    </div>
  );
}
