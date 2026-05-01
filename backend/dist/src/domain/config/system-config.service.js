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
var SystemConfigService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemConfigService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const cache_service_1 = require("../../infra/redis/cache.service");
let SystemConfigService = SystemConfigService_1 = class SystemConfigService {
    constructor(prisma, cache) {
        this.prisma = prisma;
        this.cache = cache;
        this.logger = new common_1.Logger(SystemConfigService_1.name);
        this.CACHE_TTL = 600;
    }
    async get(key) {
        const cacheKey = `sys_config:${key}`;
        const cached = await this.cache.get(cacheKey);
        if (cached !== null)
            return cached;
        const config = await this.prisma.systemConfig.findUnique({ where: { key } });
        const value = config?.value ?? null;
        await this.cache.set(cacheKey, value, this.CACHE_TTL);
        return value;
    }
    async getNumber(key, fallback) {
        const val = await this.get(key);
        if (!val)
            return fallback;
        const num = parseInt(val, 10);
        return isNaN(num) ? fallback : num;
    }
    async getBoolean(key, fallback) {
        const val = await this.get(key);
        if (!val)
            return fallback;
        return val.toLowerCase() === 'true' || val === '1';
    }
    async set(key, value, updatedBy) {
        await this.prisma.systemConfig.upsert({
            where: { key },
            update: { value, updatedBy },
            create: { key, value, updatedBy },
        });
        await this.cache.del(`sys_config:${key}`);
        this.logger.log(`Cap nhat system config: ${key} = ${value}`);
    }
    async invalidateCache(key) {
        await this.cache.del(`sys_config:${key}`);
    }
};
exports.SystemConfigService = SystemConfigService;
exports.SystemConfigService = SystemConfigService = SystemConfigService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cache_service_1.CacheService])
], SystemConfigService);
//# sourceMappingURL=system-config.service.js.map