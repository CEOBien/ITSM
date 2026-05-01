import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionService } from '../../domain/permission/permission.service';
import { PERMISSION_KEY, RequiredPermission } from '../decorators/require-permission.decorator';
import type { AuthUser } from '../decorators/current-user.decorator';
import type { Request } from 'express';

/**
 * Context RBAC co the duoc inject boi handler hoac middleware de guard dung scope chinh xac.
 * Neu khong set, guard tu suy tu body/params/query.
 */
export interface PermissionContext {
  ownerId?: string;
  groupId?: string;
  userGroupIds?: string[];
}

declare module 'express' {
  interface Request {
    permissionContext?: PermissionContext;
  }
}

/**
 * PermissionGuard — kiem tra quyen RBAC dong.
 * Nguon lay context theo thu tu uu tien:
 *   1. request.permissionContext  (set thu cong boi middleware/handler)
 *   2. request.body               (POST/PATCH)
 *   3. request.params             (GET/PATCH /:id/...)
 *   4. request.query              (GET ?createdBy=... &assignedGroupId=...)
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<RequiredPermission | undefined>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Khong co @RequirePermission -> cho qua (chi can JWT)
    if (!required) return true;

    const request = context.switchToHttp().getRequest<Request & { user: AuthUser }>();
    const user = request.user;

    const permContext = this.resolveContext(request);

    const can = await this.permissionService.can(
      user.id,
      required.resource,
      required.action,
      permContext,
    );

    if (!can) {
      throw new ForbiddenException({
        code: 'AUTH_002',
        message: 'Bạn không có quyền thực hiện hành động này',
      });
    }

    return true;
  }

  /**
   * Giai quyet context RBAC theo thu tu uu tien:
   * permissionContext (set boi handler) > body > params > query
   */
  private resolveContext(request: Request): PermissionContext {
    if (request.permissionContext) {
      return request.permissionContext;
    }

    const body = (request.body as Record<string, string | undefined>) ?? {};
    const params = (request.params as Record<string, string | undefined>) ?? {};
    const query = (request.query as Record<string, string | undefined>) ?? {};

    return {
      ownerId: body['createdBy'] ?? params['createdBy'] ?? query['createdBy'],
      groupId:
        body['assignedGroupId'] ??
        params['assignedGroupId'] ??
        query['assignedGroupId'],
    };
  }
}
