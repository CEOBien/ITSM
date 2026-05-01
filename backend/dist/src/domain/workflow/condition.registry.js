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
var ConditionRegistry_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConditionRegistry = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
let ConditionRegistry = ConditionRegistry_1 = class ConditionRegistry {
    constructor(prisma) {
        this.prisma = prisma;
        this.logger = new common_1.Logger(ConditionRegistry_1.name);
        this.registry = new Map();
        this.registerAll();
    }
    registerAll() {
        this.register('change.min_approvals_met', async (entity) => {
            const change = entity;
            const config = await this.prisma.approvalConfig.findFirst({
                where: { entityType: 'CHANGE', changeTypeCode: change.typeCode, isActive: true },
            });
            if (!config || config.autoApprove)
                return true;
            const approvals = await this.prisma.changeApproval.findMany({
                where: { changeId: change.id },
            });
            const approvedCount = approvals.filter((a) => a.vote === 'APPROVE').length;
            return approvedCount >= config.minApprovals;
        });
        this.register('change.min_rejections_met', async (entity) => {
            const change = entity;
            const config = await this.prisma.approvalConfig.findFirst({
                where: { entityType: 'CHANGE', changeTypeCode: change.typeCode, isActive: true },
            });
            if (!config)
                return false;
            const approvals = await this.prisma.changeApproval.findMany({
                where: { changeId: change.id },
            });
            const rejectedCount = approvals.filter((a) => a.vote === 'REJECT').length;
            return rejectedCount >= config.minRejections;
        });
        this.register('incident.sla_not_breached', async (entity) => {
            const incident = entity;
            if (!incident.slaResolutionDue)
                return true;
            return new Date() <= incident.slaResolutionDue;
        });
        this.logger.log(`Da dang ky ${this.registry.size} condition functions`);
    }
    register(name, fn) {
        this.registry.set(name, fn);
    }
    async evaluate(name, entity, actorId) {
        const fn = this.registry.get(name);
        if (!fn) {
            throw new common_1.InternalServerErrorException(`Condition function "${name}" chua duoc dang ky trong ConditionRegistry`);
        }
        return fn(entity, actorId, this.prisma);
    }
    has(name) {
        return this.registry.has(name);
    }
};
exports.ConditionRegistry = ConditionRegistry;
exports.ConditionRegistry = ConditionRegistry = ConditionRegistry_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ConditionRegistry);
//# sourceMappingURL=condition.registry.js.map