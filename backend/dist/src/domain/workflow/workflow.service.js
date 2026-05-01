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
var WorkflowService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkflowService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const cache_service_1 = require("../../infra/redis/cache.service");
const permission_service_1 = require("../permission/permission.service");
let WorkflowService = WorkflowService_1 = class WorkflowService {
    constructor(prisma, cache, permissionService) {
        this.prisma = prisma;
        this.cache = cache;
        this.permissionService = permissionService;
        this.logger = new common_1.Logger(WorkflowService_1.name);
        this.CACHE_TTL = 600;
    }
    canSatisfyRequiredPermission(userPermissions, requiredPermission) {
        if (userPermissions.has(requiredPermission))
            return true;
        const [resource, action, scope] = requiredPermission.split(':');
        if (!resource || !action || !scope)
            return false;
        if (scope === 'own' || scope === 'group') {
            return userPermissions.has(`${resource}:${action}:all`);
        }
        return false;
    }
    async getAllowedTransitions(entityType, fromStatus) {
        const cacheKey = `workflow:${entityType}:${fromStatus}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const transitions = await this.prisma.workflowConfig.findMany({
            where: { entityType, fromStatus, isActive: true },
        });
        await this.cache.set(cacheKey, transitions, this.CACHE_TTL);
        return transitions;
    }
    async getTransition(entityType, fromStatus, toStatus) {
        const transitions = await this.getAllowedTransitions(entityType, fromStatus);
        return transitions.find((t) => t.toStatus === toStatus) ?? null;
    }
    async assertCanTransition(entityType, fromStatus, toStatus, userId) {
        const transition = await this.getTransition(entityType, fromStatus, toStatus);
        if (!transition) {
            throw new common_1.BadRequestException({
                code: 'WF_001',
                message: `Không thể chuyển [${entityType}] từ "${fromStatus}" sang "${toStatus}"`,
            });
        }
        const userPermissions = await this.permissionService.getUserPermissions(userId);
        const canDo = this.canSatisfyRequiredPermission(userPermissions, transition.requiredPermission);
        if (!canDo) {
            throw new common_1.ForbiddenException({
                code: 'WF_002',
                message: `Bạn không có quyền chuyển sang trạng thái "${toStatus}"`,
            });
        }
        return transition;
    }
    async invalidateCache(entityType, fromStatus) {
        await this.cache.del(`workflow:${entityType}:${fromStatus}`);
        this.logger.log(`Đã xoá cache workflow: ${entityType}:${fromStatus}`);
    }
    async getAvailableActions(entityType, fromStatus, userId) {
        const transitions = await this.getAllowedTransitions(entityType, fromStatus);
        const userPermissions = await this.permissionService.getUserPermissions(userId);
        return transitions.filter((t) => this.canSatisfyRequiredPermission(userPermissions, t.requiredPermission));
    }
};
exports.WorkflowService = WorkflowService;
exports.WorkflowService = WorkflowService = WorkflowService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cache_service_1.CacheService,
        permission_service_1.PermissionService])
], WorkflowService);
//# sourceMappingURL=workflow.service.js.map