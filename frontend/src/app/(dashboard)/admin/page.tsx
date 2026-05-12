'use client';

export const dynamic = 'force-dynamic';

import Link from 'next/link';
import {
  Users, UserCog, Settings, GitPullRequest,
  Activity, ChevronRight, Shield, BellRing, KeyRound, BookOpen,
} from 'lucide-react';

interface AdminModule {
  href: string;
  icon: React.ElementType;
  title: string;
  description: string;
  color: string;
  badge?: string;
}

const modules: AdminModule[] = [
  {
    href: '/admin/users',
    icon: Users,
    title: 'Quản lý người dùng',
    description: 'Tạo tài khoản, phân vai trò, khoá / mở khoá người dùng',
    color: 'bg-blue-50 text-blue-600 border-blue-100',
  },
  {
    href: '/admin/roles',
    icon: KeyRound,
    title: 'Role & Phân quyền',
    description: 'Tạo role, gán quyền cho từng role, kiểm soát truy cập theo tài nguyên',
    color: 'bg-violet-50 text-violet-600 border-violet-100',
  },
  {
    href: '/admin/assignment-groups',
    icon: UserCog,
    title: 'Nhóm xử lý (Assignment Groups)',
    description: 'Quản lý nhóm kỹ thuật, thành viên và phân nhóm xử lý sự cố',
    color: 'bg-violet-50 text-violet-600 border-violet-100',
  },
  {
    href: '/admin/sla',
    icon: Settings,
    title: 'Cấu hình SLA',
    description: 'Thiết lập chính sách SLA theo độ ưu tiên, giờ làm việc, thời gian cảnh báo',
    color: 'bg-orange-50 text-orange-600 border-orange-100',
  },
  {
    href: '/admin/workflow',
    icon: GitPullRequest,
    title: 'Quy trình xử lý',
    description: 'Cấu hình luồng trạng thái, điều kiện chuyển tiếp và quyền thực hiện',
    color: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  },
  {
    href: '/admin/notifications',
    icon: BellRing,
    title: 'Template thông báo & Email',
    description: 'Chỉnh sửa nội dung email / in-app, bật tắt rule gửi theo sự kiện hệ thống',
    color: 'bg-teal-50 text-teal-600 border-teal-100',
  },
  {
    href: '/admin/monitor',
    icon: Activity,
    title: 'Giám sát hệ thống',
    description: 'Xem tình trạng CPU, RAM, session truy cập và thống kê nghiệp vụ',
    color: 'bg-rose-50 text-rose-600 border-rose-100',
    badge: 'Live',
  },
  {
    href: '/knowledge',
    icon: BookOpen,
    title: 'Cơ sở tri thức (KB)',
    description: 'Quản lý bài viết hướng dẫn, FAQ, known errors và quy trình',
    color: 'bg-teal-50 text-teal-600 border-teal-100',
  },
];

export default function AdminPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-sm">
          <Shield className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold">Quản trị hệ thống</h1>
          <p className="text-sm text-muted-foreground">Cấu hình, giám sát và quản lý người dùng</p>
        </div>
      </div>

      {/* Module grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link key={mod.href} href={mod.href}
              className="group bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between">
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${mod.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2">
                  {mod.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 border border-rose-200 animate-pulse">
                      {mod.badge}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
              <div>
                <p className="font-semibold text-sm">{mod.title}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{mod.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
