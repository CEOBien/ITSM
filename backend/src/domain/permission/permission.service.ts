import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';

export interface PermissionContext {
  ownerId?: string;
  groupId?: string;
  userGroupIds?: string[];
}

/**
 * PermissionService — trung tâm kiểm tra quyền RBAC động
 * Đọc từ DB, cache 5 phút. Xoá cache khi role user thay đổi.
 */
@Injectable()
export class PermissionService {
  private readonly logger = new Logger(PermissionService.name);
  private readonly CACHE_TTL = 300; // 5 phút

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /**
   * Lấy danh sách tất cả permission của user (có cache)
   * Format: Set<"resource:action:scope">
   */
  async getUserPermissions(userId: string): Promise<Set<string>> {
    const cacheKey = `permissions:${userId}`;
    const cached = await this.cache.get<string[]>(cacheKey);
    if (cached) return new Set(cached);

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    const permissions = userRoles
      .flatMap((ur) => ur.role.rolePermissions)
      .map((rp) => `${rp.permission.resource}:${rp.permission.action}:${rp.permission.scope}`);

    await this.cache.set(cacheKey, permissions, this.CACHE_TTL);
    return new Set(permissions);
  }

  /**
   * Lấy danh sách roleId của user
   */
  async getUserRoleIds(userId: string): Promise<string[]> {
    const cacheKey = `role_ids:${userId}`;
    const cached = await this.cache.get<string[]>(cacheKey);
    if (cached) return cached;

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { roleId: true },
    });

    const roleIds = userRoles.map((ur) => ur.roleId);
    await this.cache.set(cacheKey, roleIds, this.CACHE_TTL);
    return roleIds;
  }

  /**
   * Kiểm tra quyền với logic scope:
   * - scope 'all'  : toàn quyền
   * - scope 'group': chỉ trong nhóm của user
   * - scope 'own'  : chỉ resource của chính mình
   */
  async can(
    userId: string,
    resource: string,
    action: string,
    context?: PermissionContext,
  ): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);

    // All scope — quyền cao nhất
    if (permissions.has(`${resource}:${action}:all`)) return true;

    // Group scope
    if (context?.groupId && context?.userGroupIds) {
      if (
        permissions.has(`${resource}:${action}:group`) &&
        context.userGroupIds.includes(context.groupId)
      ) {
        return true;
      }
    }

    // Own scope
    if (context?.ownerId) {
      if (
        permissions.has(`${resource}:${action}:own`) &&
        context.ownerId === userId
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * Kiểm tra có permission cụ thể (chỉ check string key)
   */
  async hasPermission(userId: string, permissionKey: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);
    return permissions.has(permissionKey);
  }

  /**
   * Xoá cache khi role user thay đổi — BẮT BUỘC gọi sau khi assign/revoke role
   */
  async invalidateUserCache(userId: string): Promise<void> {
    await this.cache.del(`permissions:${userId}`);
    await this.cache.del(`role_ids:${userId}`);
    this.logger.log(`Đã xoá cache permission của user: ${userId}`);
  }
}
