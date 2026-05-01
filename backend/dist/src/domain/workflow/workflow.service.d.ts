import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import { PermissionService } from '../permission/permission.service';
import type { WorkflowConfig } from '@prisma/client';
export declare class WorkflowService {
    private readonly prisma;
    private readonly cache;
    private readonly permissionService;
    private readonly logger;
    private readonly CACHE_TTL;
    constructor(prisma: PrismaService, cache: CacheService, permissionService: PermissionService);
    private canSatisfyRequiredPermission;
    getAllowedTransitions(entityType: string, fromStatus: string): Promise<WorkflowConfig[]>;
    getTransition(entityType: string, fromStatus: string, toStatus: string): Promise<WorkflowConfig | null>;
    assertCanTransition(entityType: string, fromStatus: string, toStatus: string, userId: string): Promise<WorkflowConfig>;
    invalidateCache(entityType: string, fromStatus: string): Promise<void>;
    getAvailableActions(entityType: string, fromStatus: string, userId: string): Promise<WorkflowConfig[]>;
}
