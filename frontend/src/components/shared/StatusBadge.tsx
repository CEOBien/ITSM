import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  // Incident
  NEW: { label: 'Mới', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  IN_PROGRESS: { label: 'Đang xử lý', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  ESCALATED: { label: 'Leo thang', className: 'bg-red-100 text-red-800 border-red-200' },
  RESOLVED: { label: 'Đã giải quyết', className: 'bg-green-100 text-green-800 border-green-200' },
  CLOSED: { label: 'Đã đóng', className: 'bg-gray-100 text-gray-600 border-gray-200' },
  // Change
  DRAFT: { label: 'Nháp', className: 'bg-gray-100 text-gray-600 border-gray-200' },
  SUBMITTED: { label: 'Chờ review', className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  APPROVED: { label: 'Đã phê duyệt', className: 'bg-green-100 text-green-800 border-green-200' },
  REJECTED: { label: 'Bị từ chối', className: 'bg-red-100 text-red-800 border-red-200' },
  SCHEDULED: { label: 'Đã lên lịch', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  IMPLEMENTING: { label: 'Đang triển khai', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  DONE: { label: 'Hoàn thành', className: 'bg-green-100 text-green-800 border-green-200' },
  CANCELLED: { label: 'Đã huỷ', className: 'bg-gray-100 text-gray-500 border-gray-200' },
};

const PRIORITY_CONFIG: Record<string, { label: string; className: string }> = {
  P1: { label: 'P1 — Critical', className: 'bg-red-100 text-red-800 border-red-200' },
  P2: { label: 'P2 — High', className: 'bg-orange-100 text-orange-800 border-orange-200' },
  P3: { label: 'P3 — Medium', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  P4: { label: 'P4 — Low', className: 'bg-green-100 text-green-800 border-green-200' },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

interface PriorityBadgeProps {
  priority: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? { label: status, className: 'bg-gray-100 text-gray-600' };
  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      {config.label}
    </Badge>
  );
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority] ?? { label: priority, className: 'bg-gray-100 text-gray-600' };
  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      {config.label}
    </Badge>
  );
}
