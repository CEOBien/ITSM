'use client';

export const dynamic = 'force-dynamic';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateChange } from '@/hooks/useChanges';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, X, Send, GitPullRequest } from 'lucide-react';
import { LinkButton } from '@/components/ui/link-button';
import type { LookupValue } from '@/types/common';

const schema = z.object({
  title:              z.string().min(1, 'Bắt buộc').max(255),
  description:        z.string().min(1, 'Bắt buộc'),
  typeCode:           z.string().min(1, 'Chọn loại thay đổi'),
  riskLevel:          z.string().min(1, 'Chọn mức độ rủi ro'),
  implementationPlan: z.string().min(1, 'Bắt buộc'),
  rollbackPlan:       z.string().min(1, 'Bắt buộc'),
  orgUnitId:          z.string().optional(),
  scheduledAt:        z.string().optional(),
});
type FormData = z.infer<typeof schema>;

// ─── Shared form components ───────────────────────────────────────────────────

function FormField({
  label, required, error, children,
}: {
  label: string; required?: boolean; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
        {required && <span className="text-red-500">*</span>}
        {label}
      </label>
      {children}
      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
}

function NativeSelect({
  placeholder, options, value, onChange, error,
}: {
  placeholder: string;
  options: { value: string; label: string }[];
  value?: string;
  onChange: (v: string) => void;
  error?: boolean;
}) {
  return (
    <select
      className={`w-full text-sm border rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors appearance-none ${
        error ? 'border-red-400' : 'border-input'
      }`}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

// ─── Step indicator ───────────────────────────────────────────────────────────

const CM_STEPS = [
  { n: 1, label: 'Khởi tạo' },
  { n: 2, label: 'Phê duyệt' },
  { n: 3, label: 'Triển khai' },
  { n: 4, label: 'Hoàn thành' },
];

function StepBar({ current = 1 }: { current?: number }) {
  return (
    <div className="flex items-center gap-0 flex-1">
      {CM_STEPS.map((step, idx) => (
        <div key={step.n} className="flex items-center flex-1">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
              step.n === current
                ? 'bg-violet-600 border-violet-600 text-white shadow-md'
                : step.n < current
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'bg-white border-gray-300 text-gray-400'
            }`}>
              {step.n}
            </div>
            <span className={`text-[10px] whitespace-nowrap font-medium ${
              step.n === current ? 'text-violet-600' : step.n < current ? 'text-emerald-600' : 'text-gray-400'
            }`}>{step.label}</span>
          </div>
          {idx < CM_STEPS.length - 1 && (
            <div className={`flex-1 h-0.5 mx-1 mb-4 ${step.n < current ? 'bg-emerald-400' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function NewChangePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const createMutation = useCreateChange();

  const { data: lookups } = useQuery({
    queryKey: ['admin', 'lookup-values'],
    queryFn: () => api.get<{ data: LookupValue[] }>('/admin/lookup-values').then((r) => r.data.data ?? []),
  });

  const { data: orgUnitsRes } = useQuery({
    queryKey: ['org-units'],
    queryFn: () => api.get<{ data: { id: string; name: string }[] }>('/org-units').then((r) => r.data.data ?? []),
  });

  const form = useForm<FormData>({ resolver: zodResolver(schema) });
  const { register, handleSubmit, setValue, watch, formState: { errors } } = form;

  const getLookup = (group: string) =>
    (lookups ?? []).filter((l) => l.groupCode === group && l.isActive);

  const onSubmit = async (data: FormData) => {
    const change = await createMutation.mutateAsync(data);
    if (change) router.push(`/changes/${change.id}`);
  };

  return (
    <div className="flex flex-col h-full -m-6 bg-gray-50">

      {/* ══ Top action bar ════════════════════════════════════════════ */}
      <div className="bg-violet-700 text-white px-4 py-2 flex items-center justify-between shrink-0">
        <span className="text-sm font-semibold">Thêm mới Yêu cầu thay đổi (CR)</span>
        <div className="flex items-center gap-2">
          <LinkButton href="/changes" size="sm"
            className="h-7 text-xs gap-1.5 bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded">
            <X className="h-3.5 w-3.5" /> Thoát
          </LinkButton>
          <Button size="sm" type="button"
            className="h-7 text-xs gap-1.5 bg-white text-violet-700 hover:bg-white/90 rounded"
            disabled={createMutation.isPending}
            onClick={handleSubmit(onSubmit)}
          >
            {createMutation.isPending
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Send className="h-3.5 w-3.5" />}
            Lưu nháp
          </Button>
        </div>
      </div>

      {/* ══ Header info bar ═══════════════════════════════════════════ */}
      <div className="bg-white border-b px-6 py-3 flex items-center gap-6 shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
            <GitPullRequest className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold">Yêu cầu thay đổi mới</p>
            <p className="text-[11px] text-muted-foreground">Trạng thái: <strong>Nháp</strong> — Đang khởi tạo</p>
          </div>
        </div>
        <div className="flex-1 px-4">
          <StepBar current={1} />
        </div>
      </div>

      {/* ══ Tab bar ═══════════════════════════════════════════════════ */}
      <div className="bg-white border-b px-6 shrink-0">
        <button className="px-4 py-2.5 text-xs font-medium border-b-2 border-violet-600 text-violet-600 -mb-px">
          Chi tiết yêu cầu
        </button>
      </div>

      {/* ══ Form body ═════════════════════════════════════════════════ */}
      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="grid grid-cols-5 gap-4 max-w-6xl">

          {/* ── Left panel (2/5) ────────────────────────────────────── */}
          <div className="col-span-2 space-y-4">

            {/* Thông tin chung */}
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Thông tin thay đổi</h3>
              </div>
              <div className="p-4 space-y-3">
                <FormField label="Loại thay đổi" required error={errors.typeCode?.message}>
                  <NativeSelect
                    placeholder="-- Chọn loại --"
                    options={getLookup('CHANGE_TYPE').map((l) => ({ value: l.code, label: l.label }))}
                    value={watch('typeCode')}
                    onChange={(v) => setValue('typeCode', v)}
                    error={!!errors.typeCode}
                  />
                </FormField>

                <FormField label="Mức độ rủi ro" required error={errors.riskLevel?.message}>
                  <NativeSelect
                    placeholder="-- Chọn mức độ --"
                    options={getLookup('RISK_LEVEL').map((l) => ({ value: l.code, label: l.label }))}
                    value={watch('riskLevel')}
                    onChange={(v) => setValue('riskLevel', v)}
                    error={!!errors.riskLevel}
                  />
                </FormField>

                <FormField label="Đơn vị phụ trách">
                  <NativeSelect
                    placeholder="-- Không chọn --"
                    options={(orgUnitsRes ?? []).map((u) => ({ value: u.id, label: u.name }))}
                    value={watch('orgUnitId')}
                    onChange={(v) => setValue('orgUnitId', v)}
                  />
                </FormField>

                <FormField label="Dự kiến triển khai">
                  <Input type="datetime-local" className="rounded-lg text-sm"
                    {...register('scheduledAt')} />
                </FormField>
              </div>
            </div>

            {/* Người yêu cầu */}
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Người yêu cầu</h3>
              </div>
              <div className="p-4 space-y-3">
                <FormField label="Người tạo">
                  <Input className="rounded-lg text-sm bg-gray-50 cursor-not-allowed"
                    value={user?.fullName ?? ''} readOnly />
                </FormField>
                <FormField label="Email">
                  <Input className="rounded-lg text-sm bg-gray-50 cursor-not-allowed"
                    value={user?.email ?? ''} readOnly />
                </FormField>
              </div>
            </div>
          </div>

          {/* ── Right panel (3/5) ───────────────────────────────────── */}
          <div className="col-span-3 space-y-4">

            {/* Nội dung thay đổi */}
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Nội dung yêu cầu</h3>
              </div>
              <div className="p-4 space-y-4">
                <FormField label="Tiêu đề" required error={errors.title?.message}>
                  <Input className={`rounded-lg text-sm ${errors.title ? 'border-red-400' : ''}`}
                    placeholder="Mô tả ngắn gọn yêu cầu thay đổi..."
                    {...register('title')} />
                </FormField>

                <FormField label="Mô tả chi tiết" required error={errors.description?.message}>
                  <Textarea className={`rounded-lg text-sm resize-none ${errors.description ? 'border-red-400' : ''}`}
                    placeholder="Mô tả đầy đủ lý do thay đổi, phạm vi ảnh hưởng, mục tiêu..."
                    rows={5} {...register('description')} />
                </FormField>
              </div>
            </div>

            {/* Kế hoạch */}
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Kế hoạch thực hiện</h3>
              </div>
              <div className="p-4 space-y-4">
                <FormField label="Kế hoạch triển khai" required error={errors.implementationPlan?.message}>
                  <Textarea className={`rounded-lg text-sm resize-none ${errors.implementationPlan ? 'border-red-400' : ''}`}
                    placeholder="Mô tả các bước triển khai theo trình tự..."
                    rows={4} {...register('implementationPlan')} />
                </FormField>

                <FormField label="Kế hoạch rollback" required error={errors.rollbackPlan?.message}>
                  <Textarea className={`rounded-lg text-sm resize-none ${errors.rollbackPlan ? 'border-red-400' : ''}`}
                    placeholder="Nếu thất bại, thực hiện các bước hoàn nguyên..."
                    rows={4} {...register('rollbackPlan')} />
                </FormField>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══ Bottom action bar ═════════════════════════════════════════ */}
      <div className="bg-white border-t px-6 py-3 flex items-center justify-between shrink-0">
        <LinkButton href="/changes" variant="ghost" size="sm" className="h-8 text-xs gap-1.5 rounded-lg">
          <X className="h-3.5 w-3.5" /> Huỷ bỏ
        </LinkButton>
        <Button size="sm" className="h-8 text-xs gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700"
          disabled={createMutation.isPending}
          onClick={handleSubmit(onSubmit)}
        >
          {createMutation.isPending
            ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang lưu...</>
            : <><Send className="h-3.5 w-3.5" /> Lưu nháp</>}
        </Button>
      </div>
    </div>
  );
}
