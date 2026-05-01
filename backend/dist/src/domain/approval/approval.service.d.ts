import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import type { ApprovalConfig } from '@prisma/client';
export type ApprovalResult = 'APPROVED' | 'REJECTED' | 'PENDING';
export declare class ApprovalService {
    private readonly prisma;
    private readonly cache;
    private readonly logger;
    private readonly CACHE_TTL;
    constructor(prisma: PrismaService, cache: CacheService);
    getPolicy(entityType: string, changeTypeCode: string): Promise<ApprovalConfig>;
    evaluateVotes(changeId: string): Promise<ApprovalResult>;
    invalidateCache(entityType: string, changeTypeCode: string): Promise<void>;
}
