'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight } from 'lucide-react';

interface WorkflowConfig {
  id: string;
  entityType: string;
  fromStatus: string;
  toStatus: string;
  requiredPermission: string;
  conditionFn: string | null;
  label: string | null;
  isActive: boolean;
}

export default function WorkflowAdminPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'workflow-configs'],
    queryFn: () => api.get<{ data: WorkflowConfig[] }>('/admin/workflow-configs').then((r) => r.data.data),
  });

  const grouped = data?.reduce(
    (acc, cfg) => {
      if (!acc[cfg.entityType]) acc[cfg.entityType] = [];
      acc[cfg.entityType]!.push(cfg);
      return acc;
    },
    {} as Record<string, WorkflowConfig[]>,
  );

  const entityLabels: Record<string, string> = {
    INCIDENT: 'Quy trình sự cố',
    CHANGE: 'Quy trình thay đổi',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cấu hình quy trình</h1>
        <p className="text-muted-foreground text-sm">
          Xem toàn bộ state machine — các chuyển tiếp trạng thái được định nghĩa trong DB.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        Object.entries(grouped ?? {}).map(([entityType, transitions]) => (
          <Card key={entityType}>
            <CardHeader>
              <CardTitle className="text-base">
                {entityLabels[entityType] ?? entityType}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {transitions.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                    <Badge variant="outline" className="font-mono text-xs">{t.fromStatus}</Badge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="outline" className="font-mono text-xs">{t.toStatus}</Badge>
                    <span className="flex-1 text-sm text-muted-foreground">{t.label ?? t.toStatus}</span>
                    <code className="text-xs bg-muted px-2 py-0.5 rounded">{t.requiredPermission}</code>
                    {!t.isActive && (
                      <Badge variant="destructive" className="text-xs">Tắt</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
