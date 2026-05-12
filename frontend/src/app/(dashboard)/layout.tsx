'use client';

export const dynamic = 'force-dynamic';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { authApi } from '@/lib/api/auth';
import { Sidebar } from '@/components/layout/Sidebar';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const refreshPermissions = useAuthStore((s) => s.refreshPermissions);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    // Tự động làm mới permissions từ server mỗi khi dashboard load
    // Tránh trường hợp permissions bị stale khi admin/role được cập nhật
    authApi.me().then((res) => {
      refreshPermissions(res.data.data.permissions);
    }).catch(() => {
      // Bỏ qua lỗi — dùng permissions cũ nếu không lấy được
    });
  }, [isAuthenticated, router, refreshPermissions]);

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Skeleton className="w-60 h-screen" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-muted/10">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        <div className="container max-w-7xl mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
