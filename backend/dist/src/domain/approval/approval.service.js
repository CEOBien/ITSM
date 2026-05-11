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
var ApprovalService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApprovalService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const cache_service_1 = require("../../infra/redis/cache.service");
let ApprovalService = ApprovalService_1 = class ApprovalService {
    constructor(prisma, cache) {
        this.prisma = prisma;
        this.cache = cache;
        this.logger = new common_1.Logger(ApprovalService_1.name);
        this.CACHE_TTL = 600;
    }
    async getPolicy(entityType, changeTypeCode) {
        const cacheKey = `approval_config:${entityType}:${changeTypeCode}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const config = await this.prisma.approvalConfig.findFirst({
            where: { entityType, changeTypeCode, isActive: true },
        });
        if (!config) {
            throw new common_1.NotFoundException(`Không có cấu hình phê duyệt cho ${entityType}:${changeTypeCode}`);
        }
        await this.cache.set(cacheKey, config, this.CACHE_TTL);
        return config;
    }
    async evaluateVotes(changeId) {
        const change = await this.prisma.change.findUnique({
            where: { id: changeId },
            include: { approvals: true },
        });
        if (!change)
            throw new common_1.NotFoundException(`Change ${changeId} không tồn tại`);
        const policy = await this.getPolicy('CHANGE', change.typeCode);
        if (policy.autoApprove)
            return 'APPROVED';
        const approvedCount = change.approvals.filter((a) => a.vote === 'APPROVE').length;
        const rejectedCount = change.approvals.filter((a) => a.vote === 'REJECT').length;
        if (approvedCount >= policy.minApprovals)
            return 'APPROVED';
        if (rejectedCount >= policy.minRejections)
            return 'REJECTED';
        if (policy.timeoutHours && policy.timeoutAction && change.submittedAt) {
            const deadline = new Date(change.submittedAt.getTime() + policy.timeoutHours * 3_600_000);
            if (new Date() > deadline) {
                return policy.timeoutAction;
            }
        }
        return 'PENDING';
    }
    async invalidateCache(entityType, changeTypeCode) {
        await this.cache.del(`approval_config:${entityType}:${changeTypeCode}`);
    }
};
exports.ApprovalService = ApprovalService;
exports.ApprovalService = ApprovalService = ApprovalService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cache_service_1.CacheService])
], ApprovalService);
//# sourceMappingURL=approval.service.js.map