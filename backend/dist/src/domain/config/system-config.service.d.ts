import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
export declare class SystemConfigService {
    private readonly prisma;
    private readonly cache;
    private readonly logger;
    private readonly CACHE_TTL;
    constructor(prisma: PrismaService, cache: CacheService);
    get(key: string): Promise<string | null>;
    getNumber(key: string, fallback: number): Promise<number>;
    getBoolean(key: string, fallback: boolean): Promise<boolean>;
    set(key: string, value: string, updatedBy?: string): Promise<void>;
    invalidateCache(key: string): Promise<void>;
}
