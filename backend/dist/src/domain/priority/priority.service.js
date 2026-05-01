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
var PriorityService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriorityService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const cache_service_1 = require("../../infra/redis/cache.service");
let PriorityService = PriorityService_1 = class PriorityService {
    constructor(prisma, cache) {
        this.prisma = prisma;
        this.cache = cache;
        this.logger = new common_1.Logger(PriorityService_1.name);
        this.CACHE_TTL = 600;
    }
    async calculatePriority(entityType, impactCode, urgencyCode) {
        const cacheKey = `priority_config:${entityType}:${impactCode}:${urgencyCode}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const config = await this.prisma.priorityConfig.findFirst({
            where: { entityType, impactCode, urgencyCode, isActive: true },
        });
        const priorityCode = config?.resultCode ?? 'P4';
        await this.cache.set(cacheKey, priorityCode, this.CACHE_TTL);
        return priorityCode;
    }
    async getLookupValues(groupCode) {
        const cacheKey = `lookup:${groupCode}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const values = await this.prisma.lookupValue.findMany({
            where: { groupCode, isActive: true },
            orderBy: { orderIndex: 'asc' },
        });
        await this.cache.set(cacheKey, values, this.CACHE_TTL);
        return values;
    }
    async invalidateCache(entityType, impactCode, urgencyCode) {
        await this.cache.del(`priority_config:${entityType}:${impactCode}:${urgencyCode}`);
    }
};
exports.PriorityService = PriorityService;
exports.PriorityService = PriorityService = PriorityService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cache_service_1.CacheService])
], PriorityService);
//# sourceMappingURL=priority.service.js.map