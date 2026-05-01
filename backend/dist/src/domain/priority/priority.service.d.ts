import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
export declare class PriorityService {
    private readonly prisma;
    private readonly cache;
    private readonly logger;
    private readonly CACHE_TTL;
    constructor(prisma: PrismaService, cache: CacheService);
    calculatePriority(entityType: string, impactCode: string, urgencyCode: string): Promise<string>;
    getLookupValues(groupCode: string): Promise<{}>;
    invalidateCache(entityType: string, impactCode: string, urgencyCode: string): Promise<void>;
}
