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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const workflow_service_1 = require("../../domain/workflow/workflow.service");
const sla_domain_service_1 = require("../../domain/sla/sla-domain.service");
const approval_service_1 = require("../../domain/approval/approval.service");
const system_config_service_1 = require("../../domain/config/system-config.service");
const cache_service_1 = require("../../infra/redis/cache.service");
let AdminService = class AdminService {
    constructor(prisma, workflow, sla, approval, systemConfig, cache) {
        this.prisma = prisma;
        this.workflow = workflow;
        this.sla = sla;
        this.approval = approval;
        this.systemConfig = systemConfig;
        this.cache = cache;
    }
    async getWorkflowConfigs(entityType) {
        return this.prisma.workflowConfig.findMany({
            where: entityType ? { entityType } : {},
            orderBy: [{ entityType: 'asc' }, { fromStatus: 'asc' }],
        });
    }
    async updateWorkflowConfig(id, data) {
        const config = await this.prisma.workflowConfig.findUnique({ where: { id } });
        if (!config)
            throw new common_1.NotFoundException('Workflow config không tồn tại');
        const updated = await this.prisma.workflowConfig.update({ where: { id }, data });
        await this.workflow.invalidateCache(config.entityType, config.fromStatus);
        return updated;
    }
    async getSlaRules() {
        return this.prisma.slaRule.findMany({ orderBy: [{ entityType: 'asc' }, { priorityCode: 'asc' }] });
    }
    async updateSlaRule(id, data) {
        const rule = await this.prisma.slaRule.findUnique({ where: { id } });
        if (!rule)
            throw new common_1.NotFoundException('SLA rule không tồn tại');
        const updated = await this.prisma.slaRule.update({ where: { id }, data });
        await this.sla.invalidateCache(rule.entityType, rule.priorityCode);
        return updated;
    }
    async getApprovalConfigs() {
        return this.prisma.approvalConfig.findMany({ orderBy: { changeTypeCode: 'asc' } });
    }
    async updateApprovalConfig(id, data) {
        const config = await this.prisma.approvalConfig.findUnique({ where: { id } });
        if (!config)
            throw new common_1.NotFoundException('Approval config không tồn tại');
        const updated = await this.prisma.approvalConfig.update({ where: { id }, data });
        await this.approval.invalidateCache(config.entityType, config.changeTypeCode);
        return updated;
    }
    async getSystemConfigs() {
        return this.prisma.systemConfig.findMany({ orderBy: { key: 'asc' } });
    }
    async updateSystemConfig(key, value, updatedBy) {
        await this.systemConfig.set(key, value, updatedBy);
        return { key, value };
    }
    async getLookupValues(groupCode) {
        return this.prisma.lookupValue.findMany({
            where: groupCode ? { groupCode } : {},
            orderBy: [{ groupCode: 'asc' }, { orderIndex: 'asc' }],
        });
    }
    async createLookupValue(data) {
        const created = await this.prisma.lookupValue.create({ data });
        await this.cache.del(`lookup:${data.groupCode}`);
        return created;
    }
    async getRoles() {
        return this.prisma.role.findMany({
            include: {
                rolePermissions: { include: { permission: true } },
                _count: { select: { userRoles: true } },
            },
            orderBy: { name: 'asc' },
        });
    }
    async getPermissions() {
        return this.prisma.permission.findMany({ orderBy: [{ resource: 'asc' }, { action: 'asc' }, { scope: 'asc' }] });
    }
    async createRole(data) {
        const exists = await this.prisma.role.findUnique({ where: { code: data.code } });
        if (exists)
            throw new common_1.ConflictException('Mã role đã tồn tại');
        return this.prisma.role.create({ data: { ...data, isSystem: false } });
    }
    async updateRole(id, data) {
        const role = await this.prisma.role.findUnique({ where: { id } });
        if (!role)
            throw new common_1.NotFoundException('Role không tồn tại');
        return this.prisma.role.update({ where: { id }, data });
    }
    async deleteRole(id) {
        const role = await this.prisma.role.findUnique({ where: { id } });
        if (!role)
            throw new common_1.NotFoundException('Role không tồn tại');
        if (role.isSystem)
            throw new common_1.BadRequestException('Không thể xóa role hệ thống');
        return this.prisma.role.delete({ where: { id } });
    }
    async setRolePermissions(roleId, permissionIds) {
        const role = await this.prisma.role.findUnique({ where: { id: roleId } });
        if (!role)
            throw new common_1.NotFoundException('Role không tồn tại');
        await this.prisma.$transaction([
            this.prisma.rolePermission.deleteMany({ where: { roleId } }),
            ...(permissionIds.length > 0
                ? [this.prisma.rolePermission.createMany({
                        data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
                        skipDuplicates: true,
                    })]
                : []),
        ]);
        const userRoles = await this.prisma.userRole.findMany({
            where: { roleId },
            select: { userId: true },
        });
        await Promise.all(userRoles.map((ur) => this.cache.del(`permissions:${ur.userId}`)));
        return this.prisma.role.findUnique({
            where: { id: roleId },
            include: { rolePermissions: { include: { permission: true } } },
        });
    }
    async getNotificationTemplates() {
        return this.prisma.notificationTemplate.findMany({ orderBy: { code: 'asc' } });
    }
    async updateNotificationTemplate(code, data) {
        const tmpl = await this.prisma.notificationTemplate.findUnique({ where: { code } });
        if (!tmpl)
            throw new common_1.NotFoundException('Notification template không tồn tại');
        return this.prisma.notificationTemplate.update({ where: { code }, data });
    }
    async getNotificationRules() {
        return this.prisma.notificationRule.findMany({
            orderBy: [{ eventCode: 'asc' }, { channel: 'asc' }],
        });
    }
    async updateNotificationRule(id, data) {
        const rule = await this.prisma.notificationRule.findUnique({ where: { id } });
        if (!rule)
            throw new common_1.NotFoundException('Notification rule không tồn tại');
        return this.prisma.notificationRule.update({ where: { id }, data });
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        workflow_service_1.WorkflowService,
        sla_domain_service_1.SlaDomainService,
        approval_service_1.ApprovalService,
        system_config_service_1.SystemConfigService,
        cache_service_1.CacheService])
], AdminService);
//# sourceMappingURL=admin.service.js.map