import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';

/**
 * SystemConfigService — lay cau hinh he thong tu DB, co cache
 * Admin co the thay doi gia tri qua UI ma khong can deploy lai
 */
@Injectable()
export class SystemConfigService {
  private readonly logger = new Logger(SystemConfigService.name);
  private readonly CACHE_TTL = 600; // 10 phut

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /**
   * Lay gia tri config theo key, tra ve null neu khong tim thay
   */
  async get(key: string): Promise<string | null> {
    const cacheKey = `sys_config:${key}`;
    const cached = await this.cache.get<string>(cacheKey);
    if (cached !== null) return cached;

    const config = await this.prisma.systemConfig.findUnique({ where: { key } });
    const value = config?.value ?? null;

    await this.cache.set(cacheKey, value, this.CACHE_TTL);
    return value;
  }

  /**
   * Lay gia tri config kieu so, tra ve fallback neu loi hoac khong tim thay
   */
  async getNumber(key: string, fallback: number): Promise<number> {
    const val = await this.get(key);
    if (!val) return fallback;
    const num = parseInt(val, 10);
    return isNaN(num) ? fallback : num;
  }

  /**
   * Lay gia tri config kieu boolean
   */
  async getBoolean(key: string, fallback: boolean): Promise<boolean> {
    const val = await this.get(key);
    if (!val) return fallback;
    return val.toLowerCase() === 'true' || val === '1';
  }

  /**
   * Cap nhat config va xoa cache
   */
  async set(key: string, value: string, updatedBy?: string): Promise<void> {
    await this.prisma.systemConfig.upsert({
      where: { key },
      update: { value, updatedBy },
      create: { key, value, updatedBy },
    });
    await this.cache.del(`sys_config:${key}`);
    this.logger.log(`Cap nhat system config: ${key} = ${value}`);
  }

  /**
   * Xoa cache khi config thay doi
   */
  async invalidateCache(key: string): Promise<void> {
    await this.cache.del(`sys_config:${key}`);
  }
}
