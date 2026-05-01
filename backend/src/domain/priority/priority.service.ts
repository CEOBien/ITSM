import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';

/**
 * PriorityService — tinh priority tu ma tran impact x urgency trong DB
 * Khong hardcode priority trong code
 */
@Injectable()
export class PriorityService {
  private readonly logger = new Logger(PriorityService.name);
  private readonly CACHE_TTL = 600;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /**
   * Tinh priority dua tren impact va urgency, doc tu DB
   * Fallback ve DEFAULT_PRIORITY neu khong tim thay cau hinh
   */
  async calculatePriority(
    entityType: string,
    impactCode: string,
    urgencyCode: string,
  ): Promise<string> {
    const cacheKey = `priority_config:${entityType}:${impactCode}:${urgencyCode}`;
    const cached = await this.cache.get<string>(cacheKey);
    if (cached) return cached;

    const config = await this.prisma.priorityConfig.findFirst({
      where: { entityType, impactCode, urgencyCode, isActive: true },
    });

    const priorityCode = config?.resultCode ?? 'P4';
    await this.cache.set(cacheKey, priorityCode, this.CACHE_TTL);
    return priorityCode;
  }

  /**
   * Lay tat ca lookup values theo group — dung cho dropdown UI
   */
  async getLookupValues(groupCode: string) {
    const cacheKey = `lookup:${groupCode}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    const values = await this.prisma.lookupValue.findMany({
      where: { groupCode, isActive: true },
      orderBy: { orderIndex: 'asc' },
    });

    await this.cache.set(cacheKey, values, this.CACHE_TTL);
    return values;
  }

  /**
   * Xoa cache khi admin cap nhat priority matrix
   */
  async invalidateCache(entityType: string, impactCode: string, urgencyCode: string): Promise<void> {
    await this.cache.del(`priority_config:${entityType}:${impactCode}:${urgencyCode}`);
  }
}
