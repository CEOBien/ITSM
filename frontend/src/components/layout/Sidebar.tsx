'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { usePermission } from '@/hooks/usePermission';
import {
  LayoutDashboard,
  AlertTriangle,
  GitPullRequest,
  Users,
  Settings,
  ShieldCheck,
  LogOut,
  Bell,
  UserCog,
  Activity,
  BellRing,
  History,
  KeyRound,
  BookOpen,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  resource?: string;
  action?: string;
}

const navItems: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, resource: 'dashboard', action: 'read' },
  { href: '/incidents', label: 'Sự cố', icon: AlertTriangle, resource: 'incident', action: 'read' },
  { href: '/changes', label: 'Thay đổi', icon: GitPullRequest, resource: 'change', action: 'read' },
  { href: '/knowledge', label: 'Tri thức (KB)', icon: BookOpen, resource: 'knowledge', action: 'read' },
];

const adminItems: NavItem[] = [
  { href: '/admin/users', label: 'Người dùng', icon: Users, resource: 'user', action: 'read' },
  { href: '/admin/roles', label: 'Role & Quyền', icon: KeyRound, resource: 'config', action: 'rbac' },
  { href: '/admin/assignment-groups', label: 'Nhóm xử lý', icon: UserCog, resource: 'config', action: 'rbac' },
  { href: '/admin/sla', label: 'Cấu hình SLA', icon: Settings, resource: 'config', action: 'sla' },
  { href: '/admin/workflow', label: 'Quy trình', icon: GitPullRequest, resource: 'config', action: 'workflow' },
  { href: '/admin/notifications', label: 'Thông báo & Mail', icon: BellRing, resource: 'config', action: 'notification' },
  { href: '/admin/monitor', label: 'Giám sát', icon: Activity, resource: 'config', action: 'rbac' },
  { href: '/admin/audit-log', label: 'Lịch sử thay đổi', icon: History, resource: 'audit', action: 'read' },
];

function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const canSee = usePermission(item.resource ?? 'dashboard', item.action ?? 'read');

  if (!canSee) return null;

  const isActive = item.href === '/'
    ? pathname === '/'
    : pathname.startsWith(item.href);

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        isActive
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
      )}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const canAdmin = usePermission('user', 'manage');

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 border-r bg-background flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <span className="font-bold text-sm">Mini ITSM</span>
      </div>

      {/* Điều hướng */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}

        {canAdmin && (
          <>
            <div className="pt-4 pb-2 px-3">
              <Link href="/admin"
                className={cn(
                  'text-xs font-semibold uppercase tracking-wider transition-colors',
                  pathname.startsWith('/admin')
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Quản trị ›
              </Link>
            </div>
            {adminItems.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </>
        )}
      </nav>

      {/* Thông tin người dùng */}
      <div className="border-t px-3 py-4 space-y-1">
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-semibold">
            {user?.fullName?.charAt(0) ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">{user?.fullName}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
          <button className="text-muted-foreground hover:text-foreground">
            <Bell className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground w-full transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
