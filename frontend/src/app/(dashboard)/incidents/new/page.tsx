'use client';

export const dynamic = 'force-dynamic';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateIncident } from '@/hooks/useIncidents';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Loader2, X, Send, AlertTriangle, Tag, Zap, Globe,
  Users, User, Mail, FileText, AlignLeft,
  ChevronDown, Paperclip, Upload,
} from 'lucide-react';
import { LinkButton } from '@/components/ui/link-button';
import { incidentApi } from '@/lib/api/incidents';
import { getErrorMessage } from '@/lib/api/axios';
import { toast } from 'sonner';
import type { LookupValue } from '@/types/common';

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ATTACHMENT_ACCEPT = '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip';

const schema = z.object({
  title:           z.string().min(1, 'Bắt buộc').max(255),
  description:     z.string().min(1, 'Bắt buộc'),
  impactCode:      z.string().min(1, 'Chọn mức độ ảnh hưởng'),
  urgencyCode:     z.string().min(1, 'Chọn mức độ khẩn cấp'),
  categoryCode:    z.string().min(1, 'Chọn danh mục'),
  assignedGroupId: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

// ─── Field wrapper ────────────────────────────────────────────────────────────

function Field({
  label, required, error, icon, children,
}: {
  label: string; required?: boolean; error?: string;
  icon?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {icon && <span className="text-slate-400">{icon}</span>}
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-[11px] text-rose-500 font-medium">
          <span className="inline-block w-1 h-1 rounded-full bg-rose-500" />
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Native select with arrow icon ────────────────────────────────────────────

function SelectField({
  placeholder, options, value, onChange, error,
}: {
  placeholder: string;
  options: { value: string; label: string }[];
  value?: string;
  onChange: (v: string) => void;
  error?: boolean;
}) {
  return (
    <div className="relative">
      <select
        className={`w-full h-9 text-sm border rounded-lg pl-3 pr-8 bg-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all appearance-none cursor-pointer ${
          error
            ? 'border-rose-400 ring-rose-100 ring-2'
            : value
              ? 'border-slate-300 text-slate-800'
              : 'border-slate-200 text-slate-400'
        }`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
    </div>
  );
}

// ─── Section card ─────────────────────────────────────────────────────────────

function SectionCard({
  title, accent, icon, children,
}: {
  title: string;
  accent: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className={`flex items-center gap-2.5 px-4 py-3 border-b ${accent}`}>
        <span className="flex items-center justify-center w-6 h-6 rounded-md bg-white/60">
          {icon}
        </span>
        <h3 className="text-[11px] font-bold uppercase tracking-widest">{title}</h3>
      </div>
      <div className="p-4 space-y-4">{children}</div>
    </div>
  );
}

// ─── Step bar ─────────────────────────────────────────────────────────────────

const STEPS = [
  { n: 1, label: 'Khởi tạo' },
  { n: 2, label: 'Tiếp nhận' },
  { n: 3, label: 'Xử lý' },
  { n: 4, label: 'Kết thúc' },
];

function StepBar({ current = 1 }: { current?: number }) {
  return (
    <div className="flex items-center flex-1">
      {STEPS.map((step, idx) => (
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
            }`}>{step.label}</span>
          </div>
          {idx < STEPS.length - 1 && (
            <div className={`flex-1 h-px mx-2 mb-4 ${step.n < current ? 'bg-emerald-400' : 'bg-slate-200'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Readonly info chip ───────────────────────────────────────────────────────

function InfoChip({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
      <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-500 shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-700 truncate">{value}</p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NewIncidentPage() {
  const router = useRouter();
  const user   = useAuthStore((s) => s.user);
  const createMutation = useCreateIncident();
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploadingAfterCreate, setUploadingAfterCreate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: lookups } = useQuery({
    queryKey: ['admin', 'lookup-values'],
    queryFn: () =>
      api.get<{ data: LookupValue[] }>('/admin/lookup-values').then((r) => r.data.data ?? []),
  });

  const { data: groupsRes } = useQuery({
    queryKey: ['assignment-groups'],
    queryFn: () =>
      api.get<{ data: { id: string; name: string }[] }>('/assignment-groups')
        .then((r) => r.data.data ?? []),
  });

  const form = useForm<FormData>({ resolver: zodResolver(schema) });
  const { register, handleSubmit, setValue, watch, formState: { errors } } = form;

  const getLookup = (group: string) =>
    (lookups ?? []).filter((l) => l.groupCode === group && l.isActive);

  const addPendingFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const next: File[] = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (f.size > MAX_ATTACHMENT_BYTES) {
        toast.error(`File "${f.name}" vượt quá 10 MB`);
        continue;
      }
      next.push(f);
    }
    if (next.length) setPendingFiles((prev) => [...prev, ...next]);
  };

  const onSubmit = async (data: FormData) => {
    const incident = await createMutation.mutateAsync(data);
    if (!incident) return;

    if (pendingFiles.length > 0) {
      setUploadingAfterCreate(true);
      try {
        for (const file of pendingFiles) {
          await incidentApi.uploadAttachment(incident.id, file);
        }
        toast.success(`Đã đính kèm ${pendingFiles.length} tệp`);
      } catch (e) {
        toast.error(getErrorMessage(e));
      } finally {
        setUploadingAfterCreate(false);
      }
    }

    router.push(`/incidents/${incident.id}`);
  };

  return (
    <div className="flex flex-col h-full -m-6 bg-slate-50/80">

      {/* ══ Top action bar ════════════════════════════════════════════ */}
      <div className="bg-slate-900 text-white px-5 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-orange-500 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-wide">Thêm mới Sự cố</span>
        </div>
        <div className="flex items-center gap-2">
          <LinkButton href="/incidents" size="sm"
            className="h-7 text-xs gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg">
            <X className="h-3.5 w-3.5" /> Thoát
          </LinkButton>
          <Button size="sm" type="button"
            className="h-7 text-xs gap-1.5 bg-orange-500 hover:bg-orange-600 text-white border-0 rounded-lg shadow-sm"
            disabled={createMutation.isPending || uploadingAfterCreate}
            onClick={handleSubmit(onSubmit)}
          >
            {createMutation.isPending || uploadingAfterCreate
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Send className="h-3.5 w-3.5" />}
            Gửi yêu cầu
          </Button>
        </div>
      </div>

      {/* ══ Header info + step bar ════════════════════════════════════ */}
      <div className="bg-white border-b px-6 py-3 flex items-center gap-6 shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-500 flex items-center justify-center ring-2 ring-orange-100">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Sự cố mới</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-400" />
              <p className="text-[11px] text-slate-500">Trạng thái: <span className="font-semibold text-slate-700">Mới</span> — Đang khởi tạo</p>
            </div>
          </div>
        </div>
        <div className="w-px h-10 bg-slate-100 shrink-0" />
        <div className="flex-1 px-2">
          <StepBar current={1} />
        </div>
      </div>

      {/* ══ Tab bar ═══════════════════════════════════════════════════ */}
      <div className="bg-white border-b px-6 shrink-0">
        <button className="px-1 py-2.5 text-xs font-semibold border-b-2 border-orange-500 text-orange-600 -mb-px tracking-wide">
          Chi tiết yêu cầu
        </button>
      </div>

      {/* ══ Form body ═════════════════════════════════════════════════ */}
      <div className="flex-1 overflow-auto px-6 py-5">
        <div className="grid grid-cols-5 gap-5 max-w-6xl">

          {/* ── Left panel (2/5) ────────────────────────────────────── */}
          <div className="col-span-2 space-y-5">

            {/* Thông tin phân loại */}
            <SectionCard
              title="Phân loại sự cố"
              accent="bg-blue-50 border-blue-100 text-blue-700"
              icon={<Tag className="h-3.5 w-3.5 text-blue-500" />}
            >
              <Field label="Danh mục" required icon={<Tag className="h-3 w-3" />} error={errors.categoryCode?.message}>
                <SelectField
                  placeholder="Chọn danh mục sự cố..."
                  options={getLookup('CATEGORY').map((l) => ({ value: l.code, label: l.label }))}
                  value={watch('categoryCode')}
                  onChange={(v) => setValue('categoryCode', v)}
                  error={!!errors.categoryCode}
                />
              </Field>

              <Field label="Mức độ khẩn cấp" required icon={<Zap className="h-3 w-3" />} error={errors.urgencyCode?.message}>
                <SelectField
                  placeholder="Chọn mức khẩn cấp..."
                  options={getLookup('URGENCY_LEVEL').map((l) => ({ value: l.code, label: l.label }))}
                  value={watch('urgencyCode')}
                  onChange={(v) => setValue('urgencyCode', v)}
                  error={!!errors.urgencyCode}
                />
              </Field>

              <Field label="Mức độ ảnh hưởng" required icon={<Globe className="h-3 w-3" />} error={errors.impactCode?.message}>
                <SelectField
                  placeholder="Chọn phạm vi ảnh hưởng..."
                  options={getLookup('IMPACT_LEVEL').map((l) => ({ value: l.code, label: l.label }))}
                  value={watch('impactCode')}
                  onChange={(v) => setValue('impactCode', v)}
                  error={!!errors.impactCode}
                />
              </Field>
            </SectionCard>

            {/* Phân công */}
            <SectionCard
              title="Nhóm tiếp nhận"
              accent="bg-violet-50 border-violet-100 text-violet-700"
              icon={<Users className="h-3.5 w-3.5 text-violet-500" />}
            >
              <Field label="Nhóm xử lý" icon={<Users className="h-3 w-3" />}>
                <SelectField
                  placeholder="Mặc định: Nhóm Service Desk L1"
                  options={(groupsRes ?? []).map((g) => ({ value: g.id, label: g.name }))}
                  value={watch('assignedGroupId')}
                  onChange={(v) => setValue('assignedGroupId', v)}
                />
              </Field>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Để trống sẽ tự động phân công cho nhóm Service Desk tuyến 1.
              </p>
            </SectionCard>

            {/* Người báo cáo */}
            <SectionCard
              title="Người báo cáo"
              accent="bg-emerald-50 border-emerald-100 text-emerald-700"
              icon={<User className="h-3.5 w-3.5 text-emerald-500" />}
            >
              <InfoChip
                icon={<User className="h-3.5 w-3.5" />}
                label="Họ tên"
                value={user?.fullName ?? '—'}
              />
              <InfoChip
                icon={<Mail className="h-3.5 w-3.5" />}
                label="Email"
                value={user?.email ?? '—'}
              />
            </SectionCard>
          </div>

          {/* ── Right panel (3/5) ───────────────────────────────────── */}
          <div className="col-span-3 flex flex-col gap-5">

            {/* Nội dung sự cố */}
            <SectionCard
              title="Nội dung sự cố"
              accent="bg-orange-50 border-orange-100 text-orange-700"
              icon={<FileText className="h-3.5 w-3.5 text-orange-500" />}
            >
              <Field label="Tiêu đề ngắn gọn" required icon={<FileText className="h-3 w-3" />} error={errors.title?.message}>
                <Input
                  className={`h-9 rounded-lg text-sm placeholder:text-slate-400 ${
                    errors.title ? 'border-rose-400 ring-2 ring-rose-100' : 'border-slate-200 focus:border-primary'
                  }`}
                  placeholder="VD: Hệ thống Core Banking không thể đăng nhập từ 10h sáng..."
                  {...register('title')}
                />
              </Field>

              <Field label="Mô tả chi tiết" required icon={<AlignLeft className="h-3 w-3" />} error={errors.description?.message}>
                <div className="relative">
                  <Textarea
                    className={`rounded-lg text-sm resize-none placeholder:text-slate-400 leading-relaxed ${
                      errors.description ? 'border-rose-400 ring-2 ring-rose-100' : 'border-slate-200 focus:border-primary'
                    }`}
                    placeholder={`Mô tả đầy đủ sự cố:
• Triệu chứng cụ thể đang xảy ra
• Phạm vi ảnh hưởng (bao nhiêu người / hệ thống)
• Thời điểm bắt đầu xảy ra
• Các bước để tái hiện lỗi (nếu có)
• Đã thử xử lý gì chưa?`}
                    rows={13}
                    {...register('description')}
                  />
                </div>
              </Field>

              <Field label="Tệp đính kèm (tuỳ chọn)" icon={<Paperclip className="h-3 w-3" />}>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  multiple
                  accept={ATTACHMENT_ACCEPT}
                  onChange={(e) => {
                    addPendingFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/[0.03] transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    addPendingFiles(e.dataTransfer.files);
                  }}
                >
                  <Upload className="h-6 w-6 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-600 font-medium">Kéo thả hoặc bấm để chọn — PDF, Office, ảnh, ZIP (tối đa 10 MB / file)</p>
                </div>
                {pendingFiles.length > 0 && (
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {pendingFiles.map((f, idx) => (
                      <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 bg-slate-50 rounded-md px-2 py-1.5">
                        <span className="truncate">{f.name}</span>
                        <button
                          type="button"
                          className="shrink-0 text-rose-600 font-semibold hover:underline"
                          onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          Xoá
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Field>
            </SectionCard>

            {/* Tips box */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-blue-700 mb-1">Lưu ý khi khai báo sự cố</p>
                <ul className="text-[11px] text-blue-600 space-y-0.5 leading-relaxed">
                  <li>• Mô tả càng chi tiết, đội hỗ trợ xử lý càng nhanh.</li>
                  <li>• Sự cố sẽ được tự động gán SLA dựa trên mức độ khẩn cấp và ảnh hưởng.</li>
                  <li>• Bạn sẽ nhận thông báo khi có cập nhật xử lý.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
