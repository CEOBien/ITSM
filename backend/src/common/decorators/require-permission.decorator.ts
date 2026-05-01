import { SetMetadata } from '@nestjs/common';

export const PERMISSION_KEY = 'required_permission';

export interface RequiredPermission {
  resource: string;
  action: string;
}

/**
 * @RequirePermission('incident', 'create') — decorator danh dau endpoint can quyen gi
 * Ket hop voi PermissionGuard de kiem tra dong
 */
export const RequirePermission = (resource: string, action: string) =>
  SetMetadata(PERMISSION_KEY, { resource, action } satisfies RequiredPermission);
