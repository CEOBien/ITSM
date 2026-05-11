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
var SlaDomainService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlaDomainService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const cache_service_1 = require("../../infra/redis/cache.service");
let SlaDomainService = SlaDomainService_1 = class SlaDomainService {
    constructor(prisma, cache) {
        this.prisma = prisma;
        this.cache = cache;
        this.logger = new common_1.Logger(SlaDomainService_1.name);
        this.CACHE_TTL = 600;
    }
    async getRuleByPriority(entityType, priorityCode) {
        const cacheKey = `sla_rule:${entityType}:${priorityCode}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const rule = await this.prisma.slaRule.findFirst({
            where: { entityType, priorityCode, isActive: true },
        });
        if (!rule) {
            throw new common_1.NotFoundException(`Không tìm thấy quy tắc SLA cho ${entityType}:${priorityCode}`);
        }
        await this.cache.set(cacheKey, rule, this.CACHE_TTL);
        return rule;
    }
    async calculateDueDates(entityType, priorityCode, from) {
        const rule = await this.getRuleByPriority(entityType, priorityCode);
        if (rule.businessHoursOnly) {
            return {
                responseDue: this.addWorkingMinutes(from, rule.responseMinutes, rule),
                resolutionDue: this.addWorkingMinutes(from, rule.resolutionMinutes, rule),
            };
        }
        return {
            responseDue: new Date(from.getTime() + rule.responseMinutes * 60_000),
            resolutionDue: new Date(from.getTime() + rule.resolutionMinutes * 60_000),
        };
    }
    async calculateWarningTime(entityType, priorityCode, slaResolutionDue) {
        const rule = await this.getRuleByPriority(entityType, priorityCode);
        const totalMs = rule.resolutionMinutes * 60_000;
        const warningMs = totalMs * (rule.warningThresholdPct / 100);
        return new Date(slaResolutionDue.getTime() - (totalMs - warningMs));
    }
    addWorkingMinutes(from, minutes, rule) {
        const workStart = rule.workStartHour;
        const workEnd = rule.workEndHour;
        const workDays = rule.workDays.split(',').map(Number);
        let current = new Date(from);
        let remaining = minutes;
        if (!this.isWorkingTime(current, workStart, workEnd, workDays)) {
            current = this.nextWorkingMinute(current, workStart, workEnd, workDays);
        }
        while (remaining > 0) {
            const endOfDay = new Date(current);
            endOfDay.setHours(workEnd, 0, 0, 0);
            const minutesUntilEOD = Math.max(0, Math.floor((endOfDay.getTime() - current.getTime()) / 60_000));
            if (remaining <= minutesUntilEOD) {
                current = new Date(current.getTime() + remaining * 60_000);
                remaining = 0;
            }
            else {
                remaining -= minutesUntilEOD;
                current = this.nextWorkingMinute(new Date(endOfDay.getTime() + 60_000), workStart, workEnd, workDays);
            }
        }
        return current;
    }
    isWorkingTime(date, workStart, workEnd, workDays) {
        const day = date.getDay();
        const hour = date.getHours();
        return workDays.includes(day) && hour >= workStart && hour < workEnd;
    }
    nextWorkingMinute(from, workStart, workEnd, workDays) {
        let current = new Date(from);
        current.setSeconds(0, 0);
        for (let i = 0; i < 14 * 24 * 60; i++) {
            if (this.isWorkingTime(current, workStart, workEnd, workDays)) {
                return current;
            }
            current = new Date(current.getTime() + 60_000);
        }
        return current;
    }
    async invalidateCache(entityType, priorityCode) {
        await this.cache.del(`sla_rule:${entityType}:${priorityCode}`);
    }
};
exports.SlaDomainService = SlaDomainService;
exports.SlaDomainService = SlaDomainService = SlaDomainService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cache_service_1.CacheService])
], SlaDomainService);
//# sourceMappingURL=sla-domain.service.js.map