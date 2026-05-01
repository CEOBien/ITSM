import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
export interface PermissionContext {
    ownerId?: string;
    groupId?: string;
    userGroupIds?: string[];
}
export declare class PermissionService {
    private readonly prisma;
    private readonly cache;
    private readonly logger;
    private readonly CACHE_TTL;
    constructor(prisma: PrismaService, cache: CacheService);
    getUserPermissions(userId: string): Promise<Set<string>>;
    getUserRoleIds(userId: string): Promise<string[]>;
    can(userId: string, resource: string, action: string, context?: PermissionContext): Promise<boolean>;
    hasPermission(userId: string, permissionKey: string): Promise<boolean>;
    invalidateUserCache(userId: string): Promise<void>;
}
