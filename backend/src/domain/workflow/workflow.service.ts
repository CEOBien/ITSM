import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import { PermissionService } from '../permission/permission.service';
import type { WorkflowConfig } from '@prisma/client';

/**
 * WorkflowService — State Machine động đọc từ DB
 * - Không hardcode trạng thái chuyển tiếp trong code
 * - Admin có thể thêm transition mới qua UI, cache tự động làm mới
 */
@Injectable()
export class WorkflowService {
  private readonly logger = new Logger(WorkflowService.name);
  private readonly CACHE_TTL = 600; // 10 phút

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly permissionService: PermissionService,
  ) {}

  private canSatisfyRequiredPermission(
    userPermissions: Set<string>,
    requiredPermission: string,
  ): boolean {
    if (userPermissions.has(requiredPermission)) return true;

    const [resource, action, scope] = requiredPermission.split(':');
    if (!resource || !action || !scope) return false;

    // Scope all là cấp quyền cao nhất: nếu user có all thì được phép thực hiện
    // mọi transition yêu cầu own/group cùng resource+action.
    if (scope === 'own' || scope === 'group') {
      return userPermissions.has(`${resource}:${action}:all`);
    }

    return false;
  }

  /**
   * Lấy tất cả transition hợp lệ từ DB, cache 10 phút
   */
  async getAllowedTransitions(
    entityType: string,
    fromStatus: string,
  ): Promise<WorkflowConfig[]> {
    const cacheKey = `workflow:${entityType}:${fromStatus}`;
    const cached = await this.cache.get<WorkflowConfig[]>(cacheKey);
    if (cached) return cached;

    const transitions = await this.prisma.workflowConfig.findMany({
      where: { entityType, fromStatus, isActive: true },
    });

    await this.cache.set(cacheKey, transitions, this.CACHE_TTL);
    return transitions;
  }

  /**
   * Lấy một transition cụ thể, null nếu không tồn tại
   */
  async getTransition(
    entityType: string,
    fromStatus: string,
    toStatus: string,
  ): Promise<WorkflowConfig | null> {
    const transitions = await this.getAllowedTransitions(entityType, fromStatus);
    return transitions.find((t) => t.toStatus === toStatus) ?? null;
  }

  /**
   * Kiểm tra user có quyền chuyển sang trạng thái mới.
   * Throw BadRequestException nếu transition không tồn tại.
   * Throw ForbiddenException nếu user không đủ quyền.
   */
  async assertCanTransition(
    entityType: string,
    fromStatus: string,
    toStatus: string,
    userId: string,
  ): Promise<WorkflowConfig> {
    const transition = await this.getTransition(entityType, fromStatus, toStatus);

    if (!transition) {
      throw new BadRequestException({
        code: 'WF_001',
        message: `Không thể chuyển [${entityType}] từ "${fromStatus}" sang "${toStatus}"`,
      });
    }

    const userPermissions = await this.permissionService.getUserPermissions(userId);
    const canDo = this.canSatisfyRequiredPermission(userPermissions, transition.requiredPermission);

    if (!canDo) {
      throw new ForbiddenException({
        code: 'WF_002',
        message: `Bạn không có quyền chuyển sang trạng thái "${toStatus}"`,
      });
    }

    return transition;
  }

  /**
   * Xoá cache khi admin cập nhật workflow config
   */
  async invalidateCache(entityType: string, fromStatus: string): Promise<void> {
    await this.cache.del(`workflow:${entityType}:${fromStatus}`);
    this.logger.log(`Đã xoá cache workflow: ${entityType}:${fromStatus}`);
  }

  /**
   * Lấy danh sách trạng thái có thể chuyển đến từ trạng thái hiện tại
   * Dùng để hiển thị action buttons trên UI
   */
  async getAvailableActions(
    entityType: string,
    fromStatus: string,
    userId: string,
  ): Promise<WorkflowConfig[]> {
    const transitions = await this.getAllowedTransitions(entityType, fromStatus);
    const userPermissions = await this.permissionService.getUserPermissions(userId);

    return transitions.filter((t) =>
      this.canSatisfyRequiredPermission(userPermissions, t.requiredPermission),
    );
  }
}
