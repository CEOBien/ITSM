'use client';

import { useAuthStore } from '@/stores/authStore';

/**
 * Hook kiem tra quyen RBAC tren UI
 * Doc tu permissions da lay khi dang nhap (cache trong Zustand)
 * KHONG check role — chi check permission key cu the
 */
export function usePermission(resource: string, action: string): boolean {
  const permissions = useAuthStore((s) => s.permissions);
  // Check tat ca scope: own, group, all
  return (
    permissions.has(`${resource}:${action}:all`) ||
    permissions.has(`${resource}:${action}:group`) ||
    permissions.has(`${resource}:${action}:own`)
  );
}

export function useHasPermission(permissionKey: string): boolean {
  const permissions = useAuthStore((s) => s.permissions);
  return permissions.has(permissionKey);
}

export function useCanAny(checks: { resource: string; action: string }[]): boolean {
  const permissions = useAuthStore((s) => s.permissions);
  return checks.some(
    ({ resource, action }) =>
      permissions.has(`${resource}:${action}:all`) ||
      permissions.has(`${resource}:${action}:group`) ||
      permissions.has(`${resource}:${action}:own`),
  );
}
