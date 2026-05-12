'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { getErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Mail, MessageSquare, Bell, ChevronDown, ChevronRight,
  Edit2, Check, X, ToggleLeft, ToggleRight, Info, Loader2,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface NotificationTemplate {
  code: string;
  channel: string;
  subjectTemplate: string | null;
  bodyTemplate: string;
  isActive: boolean;
}

interface NotificationRule {
  id: string;
  eventCode: string;
  recipientPermission: string;
  channel: string;
  templateCode: string;
  isActive: boolean;
}

// ─── Variable hint map theo template code ────────────────────────────────────

const VARS_BY_CODE: Record<string, string[]> = {
  INCIDENT_ASSIGNED_EMAIL:         ['{{ticket_no}}', '{{title}}', '{{user_name}}', '{{priority}}', '{{sla_due}}'],
  INCIDENT_ASSIGNED_INAPP:         ['{{ticket_no}}'],
  INCIDENT_SLA_WARNING_EMAIL:      ['{{ticket_no}}', '{{title}}', '{{minutes_remaining}}'],
  INCIDENT_SLA_WARNING_INAPP:      ['{{ticket_no}}', '{{minutes_remaining}}'],
  INCIDENT_ESCALATED_EMAIL:        ['{{ticket_no}}', '{{title}}', '{{reason}}', '{{assigned_group}}'],
  INCIDENT_ESCALATED_INAPP:        ['{{ticket_no}}'],
  INCIDENT_RESOLVED_EMAIL:         ['{{ticket_no}}', '{{title}}', '{{resolution_note}}'],
  CHANGE_APPROVAL_REQUIRED_EMAIL:  ['{{cr_no}}', '{{title}}', '{{change_type}}', '{{risk_level}}'],
  CHANGE_APPROVAL_REQUIRED_INAPP:  ['{{cr_no}}', '{{title}}'],
  CHANGE_APPROVED_EMAIL:           ['{{cr_no}}', '{{title}}'],
  CHANGE_REJECTED_EMAIL:           ['{{cr_no}}', '{{title}}'],
  CHANGE_SCHEDULED_EMAIL:          ['{{cr_no}}', '{{title}}', '{{scheduled_at}}'],
};

const EVENT_LABELS: Record<string, string> = {
  INCIDENT_CREATED:         'Sự cố được tạo mới',
  INCIDENT_IN_PROGRESS:     'Sự cố chuyển sang đang xử lý',
  INCIDENT_SLA_WARNING:     'Cảnh báo SLA sự cố',
  INCIDENT_ESCALATED:       'Sự cố leo thang',
  INCIDENT_RESOLVED:        'Sự cố đã giải quyết',
  CHANGE_SUBMITTED:         'Change Request gửi duyệt',
  CHANGE_APPROVED:          'Change Request được duyệt',
  CHANGE_REJECTED:          'Change Request bị từ chối',
  CHANGE_SCHEDULED:         'Change Request lên lịch',
};

// ─── TemplateEditor ───────────────────────────────────────────────────────────

function TemplateEditor({
  tmpl,
  onClose,
}: {
  tmpl: NotificationTemplate;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [subject, setSubject] = useState(tmpl.subjectTemplate ?? '');
  const [body, setBody]       = useState(tmpl.bodyTemplate);
  const vars = VARS_BY_CODE[tmpl.code] ?? [];

  const mutation = useMutation({
    mutationFn: () =>
      api.patch(`/admin/notification-templates/${tmpl.code}`, {
        subjectTemplate: subject.trim() || null,
        bodyTemplate: body,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notif-templates'] });
      toast.success('Đã lưu template');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const insertVar = (v: string) => setBody((b) => b + v);

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b shrink-0">
          <div className="flex items-center gap-2">
            {tmpl.channel === 'EMAIL'
              ? <Mail className="h-4 w-4 text-blue-600" />
              : <MessageSquare className="h-4 w-4 text-emerald-600" />}
            <span className="font-semibold text-sm">{tmpl.code}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-mono">{tmpl.channel}</span>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* Biến có sẵn */}
          {vars.length > 0 && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-blue-600 mb-2 flex items-center gap-1">
                <Info className="h-3 w-3" /> Biến có thể dùng (click để chèn vào body)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {vars.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVar(v)}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-blue-200 text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subject */}
          {tmpl.channel === 'EMAIL' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1 block">
                Tiêu đề email (Subject)
              </label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="VD: [{{ticket_no}}] Ticket đã được phân công cho bạn"
                className="text-sm rounded-xl"
              />
            </div>
          )}

          {/* Body */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1 block">
              Nội dung {tmpl.channel === 'IN_APP' ? '(In-app)' : '(Plain text — hệ thống bọc HTML song ngữ tự động)'}
            </label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={9}
              placeholder="Nhập nội dung template, dùng {{biến}} để chèn giá trị động"
              className="text-sm rounded-xl font-mono resize-y"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-4 border-t shrink-0">
          <Button variant="ghost" size="sm" className="rounded-xl" onClick={onClose}>Huỷ</Button>
          <Button
            size="sm"
            className="rounded-xl gap-1.5"
            disabled={mutation.isPending || !body.trim()}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Lưu template
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── TemplateCard ─────────────────────────────────────────────────────────────

function TemplateCard({ tmpl }: { tmpl: NotificationTemplate }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);

  const toggleMutation = useMutation({
    mutationFn: () =>
      api.patch(`/admin/notification-templates/${tmpl.code}`, { isActive: !tmpl.isActive }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notif-templates'] });
      toast.success(tmpl.isActive ? 'Đã tắt template' : 'Đã bật template');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const channelColor = tmpl.channel === 'EMAIL'
    ? 'bg-blue-50 text-blue-700 border-blue-200'
    : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <>
      <div className={`bg-white border rounded-xl shadow-sm overflow-hidden ${!tmpl.isActive ? 'opacity-55' : ''}`}>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${channelColor}`}>
            {tmpl.channel === 'EMAIL' ? <Mail className="h-2.5 w-2.5" /> : <MessageSquare className="h-2.5 w-2.5" />}
            {tmpl.channel}
          </div>
          <code className="flex-1 text-xs font-mono text-slate-700 truncate">{tmpl.code}</code>

          <button
            className="text-muted-foreground hover:text-blue-600 transition-colors"
            onClick={() => setEditing(true)}
            title="Chỉnh sửa"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>

          <button
            className={`transition-colors ${tmpl.isActive ? 'text-emerald-600' : 'text-slate-400'}`}
            onClick={() => toggleMutation.mutate()}
            title={tmpl.isActive ? 'Tắt template' : 'Bật template'}
          >
            {tmpl.isActive
              ? <ToggleRight className="h-4 w-4" />
              : <ToggleLeft className="h-4 w-4" />}
          </button>
        </div>

        {tmpl.subjectTemplate && (
          <div className="px-4 pb-2.5">
            <p className="text-[11px] text-slate-500 truncate">
              <span className="font-semibold text-slate-400 mr-1">Subject:</span>
              {tmpl.subjectTemplate}
            </p>
          </div>
        )}

        <div className="px-4 pb-3">
          <p className="text-[11px] text-slate-400 line-clamp-2 font-mono leading-relaxed">
            {tmpl.bodyTemplate}
          </p>
        </div>
      </div>

      {editing && <TemplateEditor tmpl={tmpl} onClose={() => setEditing(false)} />}
    </>
  );
}

// ─── RuleRow ─────────────────────────────────────────────────────────────────

function RuleRow({ rule, templates }: { rule: NotificationRule; templates: NotificationTemplate[] }) {
  const qc = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: () =>
      api.patch(`/admin/notification-rules/${rule.id}`, { isActive: !rule.isActive }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notif-rules'] });
      toast.success(rule.isActive ? 'Đã tắt rule' : 'Đã bật rule');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const channelColor = rule.channel === 'EMAIL'
    ? 'bg-blue-50 text-blue-700 border-blue-200'
    : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  const linkedTmpl = templates.find((t) => t.code === rule.templateCode);

  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 border-b last:border-0 text-sm ${!rule.isActive ? 'opacity-50' : ''}`}>
      <div className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ${channelColor}`}>
        {rule.channel === 'EMAIL' ? <Mail className="h-2.5 w-2.5" /> : <MessageSquare className="h-2.5 w-2.5" />}
        {rule.channel}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-mono text-slate-600 truncate">{rule.templateCode}</p>
        <p className="text-[10px] text-slate-400 truncate">{rule.recipientPermission}</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {!linkedTmpl?.isActive && (
          <span className="text-[9px] px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full border border-amber-200">Template tắt</span>
        )}
        <button
          className={`transition-colors ${rule.isActive ? 'text-emerald-600' : 'text-slate-400'}`}
          onClick={() => toggleMutation.mutate()}
          title={rule.isActive ? 'Tắt rule' : 'Bật rule'}
        >
          {rule.isActive ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

// ─── EventGroup ──────────────────────────────────────────────────────────────

function EventGroup({
  eventCode,
  rules,
  templates,
}: {
  eventCode: string;
  rules: NotificationRule[];
  templates: NotificationTemplate[];
}) {
  const [open, setOpen] = useState(true);
  const activeCount = rules.filter((r) => r.isActive).length;

  return (
    <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
      <button
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="h-4 w-4 text-slate-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">
            {EVENT_LABELS[eventCode] ?? eventCode}
          </p>
          <p className="text-[11px] font-mono text-slate-400">{eventCode}</p>
        </div>
        <span className="text-[11px] text-slate-500 shrink-0">{activeCount}/{rules.length} bật</span>
        {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
      </button>
      {open && (
        <div className="border-t">
          {rules.map((r) => (
            <RuleRow key={r.id} rule={r} templates={templates} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = 'templates' | 'rules';

export default function NotificationsAdminPage() {
  const [tab, setTab] = useState<Tab>('templates');

  const { data: templates = [], isLoading: tmplLoading } = useQuery({
    queryKey: ['notif-templates'],
    queryFn: () =>
      api.get<{ data: NotificationTemplate[] }>('/admin/notification-templates')
        .then((r) => r.data.data ?? []),
  });

  const { data: rules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ['notif-rules'],
    queryFn: () =>
      api.get<{ data: NotificationRule[] }>('/admin/notification-rules')
        .then((r) => r.data.data ?? []),
  });

  const emailTemplates  = templates.filter((t) => t.channel === 'EMAIL');
  const inAppTemplates  = templates.filter((t) => t.channel === 'IN_APP');
  const eventGroups     = Array.from(new Set(rules.map((r) => r.eventCode))).sort();
  const activeRules     = rules.filter((r) => r.isActive).length;
  const activeTemplates = templates.filter((t) => t.isActive).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold">Cấu hình thông báo</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Quản lý template nội dung email / in-app và quy tắc bắn thông báo theo sự kiện
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Templates email',    value: emailTemplates.length,  icon: <Mail className="h-4 w-4" />,         cls: 'text-blue-600 bg-blue-50' },
          { label: 'Templates in-app',   value: inAppTemplates.length,  icon: <MessageSquare className="h-4 w-4" />, cls: 'text-emerald-600 bg-emerald-50' },
          { label: 'Templates đang bật', value: activeTemplates,        icon: <Check className="h-4 w-4" />,         cls: 'text-violet-600 bg-violet-50' },
          { label: 'Rules đang bật',     value: activeRules,            icon: <Bell className="h-4 w-4" />,          cls: 'text-orange-600 bg-orange-50' },
        ].map((s) => (
          <div key={s.label} className="bg-white border rounded-2xl shadow-sm p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.cls}`}>{s.icon}</div>
            <div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b flex gap-0">
        {([
          { key: 'templates', label: 'Nội dung template',        icon: <Edit2 className="h-3.5 w-3.5" /> },
          { key: 'rules',     label: 'Quy tắc gửi theo sự kiện', icon: <Bell className="h-3.5 w-3.5" /> },
        ] as { key: Tab; label: string; icon: React.ReactNode }[]).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* Tab: Templates */}
      {tab === 'templates' && (
        <div className="space-y-5">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Dùng biến <code className="bg-slate-100 px-1 rounded">{'{{tên_biến}}'}</code> để chèn dữ liệu động.
            Hệ thống tự bọc nội dung trong layout HTML song ngữ khi gửi.
            Nhấn <strong>icon bút</strong> để chỉnh sửa template.
          </p>

          {tmplLoading && <p className="text-sm text-muted-foreground py-4 text-center">Đang tải…</p>}

          {emailTemplates.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-blue-600 mb-2 flex items-center gap-1">
                <Mail className="h-3 w-3" /> Email templates ({emailTemplates.length})
              </p>
              <div className="space-y-2">
                {emailTemplates.map((t) => <TemplateCard key={t.code} tmpl={t} />)}
              </div>
            </div>
          )}

          {inAppTemplates.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-600 mb-2 flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> In-app templates ({inAppTemplates.length})
              </p>
              <div className="space-y-2">
                {inAppTemplates.map((t) => <TemplateCard key={t.code} tmpl={t} />)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Rules */}
      {tab === 'rules' && (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Mỗi sự kiện có thể kích hoạt nhiều rule (Email + In-app riêng biệt).
            Tắt một rule → thông báo đó không được gửi. Tắt template → rule dùng template đó cũng mất tác dụng.
          </p>

          {rulesLoading && <p className="text-sm text-muted-foreground py-4 text-center">Đang tải…</p>}

          {eventGroups.map((eventCode) => (
            <EventGroup
              key={eventCode}
              eventCode={eventCode}
              rules={rules.filter((r) => r.eventCode === eventCode)}
              templates={templates}
            />
          ))}
        </div>
      )}
    </div>
  );
}
