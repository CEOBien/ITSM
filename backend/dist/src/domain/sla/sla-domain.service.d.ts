import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import type { SlaRule } from '@prisma/client';
export declare class SlaDomainService {
    private readonly prisma;
    private readonly cache;
    private readonly logger;
    private readonly CACHE_TTL;
    constructor(prisma: PrismaService, cache: CacheService);
    getRuleByPriority(entityType: string, priorityCode: string): Promise<SlaRule>;
    calculateDueDates(entityType: string, priorityCode: string, from: Date): Promise<{
        responseDue: Date;
        resolutionDue: Date;
    }>;
    calculateWarningTime(entityType: string, priorityCode: string, slaResolutionDue: Date): Promise<Date>;
    private addWorkingMinutes;
    private isWorkingTime;
    private nextWorkingMinute;
    invalidateCache(entityType: string, priorityCode: string): Promise<void>;
}
