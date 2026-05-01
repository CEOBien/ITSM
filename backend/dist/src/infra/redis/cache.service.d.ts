import { OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class CacheService implements OnModuleDestroy {
    private readonly config;
    private readonly logger;
    private redis;
    private isRedisReady;
    private readonly memStore;
    constructor(config: ConfigService);
    onModuleDestroy(): Promise<void>;
    private memGet;
    private memSet;
    private memDel;
    private memDelByPattern;
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
    del(key: string): Promise<void>;
    delByPattern(pattern: string): Promise<void>;
    exists(key: string): Promise<boolean>;
}
