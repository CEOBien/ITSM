'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/axios';
import { useState } from 'react';

interface SlaRule {
  id: string;
  entityType: string;
  priorityCode: string;
  responseMinutes: number;
  resolutionMinutes: number;
  escalateAfterMinutes: number;
  warningThresholdPct: number;
  isActive: boolean;
}

const SLA_FIELDS = [
  { key: 'responseMinutes', label: 'Phản hồi (phút)' },
  { key: 'resolutionMinutes', label: 'Xử lý (phút)' },
  { key: 'escalateAfterMinutes', label: 'Leo thang (phút)' },
  { key: 'warningThresholdPct', label: 'Cảnh báo (%)' },
] as const;

export default function SlaAdminPage() {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<SlaRule>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'sla-rules'],
    queryFn: () => api.get<{ data: SlaRule[] }>('/admin/sla-rules').then((r) => r.data.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: Partial<SlaRule> & { id: string }) =>
      api.patch(`/admin/sla-rules/${id}`, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'sla-rules'] });
      toast.success('Cập nhật SLA rule thành công');
      setEditingId(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const startEdit = (rule: SlaRule) => {
    setEditingId(rule.id);
    setEditValues({
      responseMinutes: rule.responseMinutes,
      resolutionMinutes: rule.resolutionMinutes,
      escalateAfterMinutes: rule.escalateAfterMinutes,
      warningThresholdPct: rule.warningThresholdPct,
    });
  };

  const priorityLabels: Record<string, string> = {
    P1: 'P1 — Critical',
    P2: 'P2 — High',
    P3: 'P3 — Medium',
    P4: 'P4 — Low',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cấu hình SLA</h1>
        <p className="text-muted-foreground text-sm">
          Chỉnh sửa ngưỡng thời gian SLA theo priority. Thay đổi sẽ áp dụng cho ticket mới.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4">
          {data?.map((rule) => (
            <Card key={rule.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base">
                  {priorityLabels[rule.priorityCode] ?? rule.priorityCode}
                </CardTitle>
                {editingId !== rule.id ? (
                  <Button size="sm" variant="outline" onClick={() => startEdit(rule)}>
                    Chỉnh sửa
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => updateMutation.mutate({ id: rule.id, ...editValues })}
                      disabled={updateMutation.isPending}
                    >
                      Lưu
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Huỷ
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  {SLA_FIELDS.map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      {editingId === rule.id ? (
                        <Input
                          type="number"
                          value={(editValues as Record<string, number>)[key] ?? 0}
                          onChange={(e) =>
                            setEditValues((v) => ({ ...v, [key]: parseInt(e.target.value, 10) }))
                          }
                          className="h-8"
                        />
                      ) : (
                        <p className="font-semibold">{(rule as unknown as Record<string, number>)[key]}</p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
