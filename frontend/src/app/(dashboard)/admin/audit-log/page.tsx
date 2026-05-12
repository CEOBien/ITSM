'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditLogApi, type AuditLogFilter } from '@/lib/api/audit-log';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  History,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const ENTITY_TYPES = ['', 'INCIDENT', 'CHANGE', 'USER'] as const;

const ACTION_COLORS: Record<string, string> = {
  CREATED:        'bg-green-100 text-green-700',
  STATUS_CHANGED: 'bg-blue-100 text-blue-700',
  ASSIGNED:       'bg-purple-100 text-purple-700',
  COMMENTED:      'bg-gray-100 text-gray-700',
  SLA_BREACHED:   'bg-red-100 text-red-700',
  ESCALATED:      'bg-orange-100 text-orange-700',
  RESOLVED:       'bg-emerald-100 text-emerald-700',
  CLOSED:         'bg-slate-100 text-slate-700',
};

export default function AuditLogPage() {
  const [filter, setFilter] = useState<AuditLogFilter>({
    page: 1,
    pageSize: 25,
  });
  const [pendingFilter, setPendingFilter] = useState<AuditLogFilter>({});
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', filter],
    queryFn: () => auditLogApi.findAll(filter),
    placeholderData: (prev) => prev,
  });

  const handleSearch = () => {
    setFilter({ ...pendingFilter, page: 1, pageSize: filter.pageSize });
  };

  const handleExport = async (fmt: 'csv' | 'xlsx') => {
    setIsExporting(true);
    try {
      await auditLogApi.downloadExport({ ...filter, format: fmt, page: 1, pageSize: 10000 });
      toast.success(`Đã xuất file ${fmt.toUpperCase()} thành công`);
    } catch {
      toast.error('Không thể xuất file, vui lòng thử lại');
    } finally {
      setIsExporting(false);
    }
  };

  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="space-y-6">
      {/* Tiêu đề */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <History className="h-6 w-6" />
            Lịch sử thay đổi
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Toàn bộ hoạt động trong hệ thống được ghi lại ở đây.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('csv')}
            disabled={isExporting}
          >
            <FileText className="h-4 w-4 mr-1" />
            CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('xlsx')}
            disabled={isExporting}
          >
            <FileSpreadsheet className="h-4 w-4 mr-1" />
            Excel
          </Button>
        </div>
      </div>

      {/* Bộ lọc */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Bộ lọc</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Loại đối tượng</Label>
              <Select
                value={pendingFilter.entityType ?? ''}
                onValueChange={(v) => setPendingFilter((f) => ({ ...f, entityType: v || undefined }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả" />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t || 'Tất cả'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">ID đối tượng</Label>
              <Input
                placeholder="Nhập Entity ID..."
                value={pendingFilter.entityId ?? ''}
                onChange={(e) =>
                  setPendingFilter((f) => ({ ...f, entityId: e.target.value || undefined }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Từ ngày</Label>
              <Input
                type="date"
                value={pendingFilter.from ?? ''}
                onChange={(e) =>
                  setPendingFilter((f) => ({ ...f, from: e.target.value || undefined }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Đến ngày</Label>
              <Input
                type="date"
                value={pendingFilter.to ?? ''}
                onChange={(e) =>
                  setPendingFilter((f) => ({ ...f, to: e.target.value || undefined }))
                }
              />
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={handleSearch}>
              <Search className="h-4 w-4 mr-1" />
              Tìm kiếm
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPendingFilter({});
                setFilter({ page: 1, pageSize: 25 });
              }}
            >
              Xoá bộ lọc
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Kết quả */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-medium">
            {isLoading ? 'Đang tải...' : `${(data?.total ?? 0).toLocaleString('vi-VN')} bản ghi`}
          </CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Button
              variant="ghost"
              size="icon"
              disabled={filter.page === 1 || isLoading}
              onClick={() => setFilter((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span>
              Trang {filter.page} / {totalPages}
            </span>
            <Button
              variant="ghost"
              size="icon"
              disabled={(filter.page ?? 1) >= totalPages || isLoading}
              onClick={() => setFilter((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Thời gian</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Loại</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Hành động</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Người thực hiện</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Ghi chú</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Thay đổi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(data?.data ?? []).map((log) => (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground text-xs">
                        {format(new Date(log.createdAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-xs">
                          {log.entityType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          ACTION_COLORS[log.action] ?? 'bg-gray-100 text-gray-700'
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {log.actor ? (
                          <div>
                            <div className="font-medium">{log.actor.fullName}</div>
                            <div className="text-xs text-muted-foreground">{log.actor.email}</div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic text-xs">Hệ thống</span>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-muted-foreground text-xs">
                        {log.note ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        {(log.oldValue ?? log.newValue) ? (
                          <details className="cursor-pointer">
                            <summary className="text-xs text-blue-600 hover:underline select-none">
                              Xem chi tiết
                            </summary>
                            <div className="mt-1 text-xs space-y-1">
                              {log.oldValue != null && (
                                <div>
                                  <span className="text-muted-foreground">Cũ: </span>
                                  <code className="bg-red-50 px-1 rounded">
                                    {JSON.stringify(log.oldValue)}
                                  </code>
                                </div>
                              )}
                              {log.newValue != null && (
                                <div>
                                  <span className="text-muted-foreground">Mới: </span>
                                  <code className="bg-green-50 px-1 rounded">
                                    {JSON.stringify(log.newValue)}
                                  </code>
                                </div>
                              )}
                            </div>
                          </details>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(data?.data?.length ?? 0) === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                        <Download className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        Không có bản ghi nào phù hợp
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
