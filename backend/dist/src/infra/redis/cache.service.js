"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var CacheService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = require("ioredis");
let CacheService = CacheService_1 = class CacheService {
    constructor(config) {
        this.config = config;
        this.logger = new common_1.Logger(CacheService_1.name);
        this.redis = null;
        this.isRedisReady = false;
        this.memStore = new Map();
        const redisUrl = this.config.get('REDIS_URL', 'redis://localhost:6379');
        try {
            this.redis = new ioredis_1.default(redisUrl, {
                maxRetriesPerRequest: 1,
                retryStrategy: (times) => {
                    if (times > 3)
                        return null;
                    return Math.min(times * 200, 1000);
                },
                lazyConnect: true,
                connectTimeout: 3000,
            });
            this.redis.on('ready', () => {
                this.isRedisReady = true;
                this.logger.log('Kết nối Redis thành công');
            });
            this.redis.on('error', (err) => {
                if (this.isRedisReady) {
                    this.logger.warn(`Redis mất kết nối: ${err.message}`);
                }
                this.isRedisReady = false;
            });
            this.redis.on('close', () => {
                this.isRedisReady = false;
            });
            void this.redis.connect().catch(() => {
                this.logger.warn('Redis không khả dụng — dùng in-memory cache (phù hợp cho dev)');
            });
        }
        catch {
            this.logger.warn('Không thể khởi tạo Redis — dùng in-memory cache');
            this.redis = null;
        }
    }
    async onModuleDestroy() {
        if (this.redis) {
            try {
                await this.redis.quit();
            }
            catch {
            }
        }
    }
    memGet(key) {
        const entry = this.memStore.get(key);
        if (!entry)
            return null;
        if (Date.now() > entry.expiresAt) {
            this.memStore.delete(key);
            return null;
        }
        return entry.value;
    }
    memSet(key, value, ttlSeconds) {
        this.memStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
    }
    memDel(key) {
        this.memStore.delete(key);
    }
    memDelByPattern(pattern) {
        const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
        for (const key of this.memStore.keys()) {
            if (regex.test(key))
                this.memStore.delete(key);
        }
    }
    async get(key) {
        try {
            if (this.isRedisReady && this.redis) {
                const value = await this.redis.get(key);
                if (!value)
                    return null;
                return JSON.parse(value);
            }
        }
        catch {
        }
        const value = this.memGet(key);
        if (!value)
            return null;
        try {
            return JSON.parse(value);
        }
        catch {
            return null;
        }
    }
    async set(key, value, ttlSeconds) {
        const serialized = JSON.stringify(value);
        try {
            if (this.isRedisReady && this.redis) {
                await this.redis.setex(key, ttlSeconds, serialized);
                return;
            }
        }
        catch {
        }
        this.memSet(key, serialized, ttlSeconds);
    }
    async del(key) {
        try {
            if (this.isRedisReady && this.redis) {
                await this.redis.del(key);
                return;
            }
        }
        catch {
        }
        this.memDel(key);
    }
    async delByPattern(pattern) {
        try {
            if (this.isRedisReady && this.redis) {
                const keys = await this.redis.keys(pattern);
                if (keys.length > 0)
                    await this.redis.del(...keys);
                return;
            }
        }
        catch {
        }
        this.memDelByPattern(pattern);
    }
    async exists(key) {
        try {
            if (this.isRedisReady && this.redis) {
                const count = await this.redis.exists(key);
                return count > 0;
            }
        }
        catch {
        }
        return this.memGet(key) !== null;
    }
};
exports.CacheService = CacheService;
exports.CacheService = CacheService = CacheService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], CacheService);
//# sourceMappingURL=cache.service.js.map