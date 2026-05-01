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
var ChangeService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangeService = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const workflow_service_1 = require("../../domain/workflow/workflow.service");
const approval_service_1 = require("../../domain/approval/approval.service");
const system_config_service_1 = require("../../domain/config/system-config.service");
const permission_service_1 = require("../../domain/permission/permission.service");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
let ChangeService = ChangeService_1 = class ChangeService {
    constructor(prisma, workflow, approval, systemConfig, permissionService, eventEmitter) {
        this.prisma = prisma;
        this.workflow = workflow;
        this.approval = approval;
        this.systemConfig = systemConfig;
        this.permissionService = permissionService;
        this.eventEmitter = eventEmitter;
        this.logger = new common_1.Logger(ChangeService_1.name);
    }
    async getUserOrgUnitId(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { orgUnitId: true },
        });
        return user?.orgUnitId ?? null;
    }
    async buildReadScopeWhere(userId) {
        const permissions = await this.permissionService.getUserPermissions(userId);
        if (permissions.has('change:read:all'))
            return null;
        const orScopes = [];
        if (permissions.has('change:read:own')) {
            orScopes.push({ createdBy: userId }, { approvals: { some: { userId } } });
        }
        if (permissions.has('change:read:group')) {
            const orgUnitId = await this.getUserOrgUnitId(userId);
            if (orgUnitId)
                orScopes.push({ orgUnitId });
        }
        if (orScopes.length === 0)
            return { id: '__NO_CHANGE_ACCESS__' };
        return { OR: orScopes };
    }
    async assertCanCommentOnChange(change, userId) {
        const userOrgUnitId = await this.getUserOrgUnitId(userId);
        const canComment = await this.permissionService.can(userId, 'change', 'comment', {
            ownerId: change.createdBy,
            groupId: change.orgUnitId ?? undefined,
            userGroupIds: userOrgUnitId ? [userOrgUnitId] : [],
        });
        if (!canComment) {
            throw new common_1.ForbiddenException('Bạn không có quyền bình luận trên Change Request này');
        }
    }
    async getAvailableActionsForUser(changeId, userId) {
        const change = await this.findOne(changeId, userId);
        const transitions = await this.workflow.getAvailableActions('CHANGE', change.status, userId);
        return transitions.map((t) => ({
            toStatus: t.toStatus ?? undefined,
            label: t.label ?? t.toStatus ?? undefined,
        }));
    }
    async create(dto, creatorId) {
        const crNo = await this.generateCrNo();
        const change = await this.prisma.$transaction(async (tx) => {
            const created = await tx.change.create({
                data: {
                    crNo,
                    title: dto.title,
                    description: dto.description,
                    typeCode: dto.typeCode,
                    status: 'DRAFT',
                    riskLevel: dto.riskLevel,
                    rollbackPlan: dto.rollbackPlan,
                    implementationPlan: dto.implementationPlan,
                    orgUnitId: dto.orgUnitId ?? null,
                    createdBy: creatorId,
                    scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
                },
                include: { creator: { select: { id: true, fullName: true } } },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: created.id,
                    action: 'CREATED',
                    newValue: { status: 'DRAFT', crNo, typeCode: dto.typeCode },
                    actorId: creatorId,
                },
            });
            return created;
        });
        this.eventEmitter.emit('change.created', { change, actorId: creatorId });
        return change;
    }
    async findAll(filters, userId) {
        const { page, pageSize, status, typeCode, riskLevel, createdBy, search } = filters;
        const where = {};
        if (status)
            where.status = status;
        if (typeCode)
            where.typeCode = typeCode;
        if (riskLevel)
            where.riskLevel = riskLevel;
        if (createdBy)
            where.createdBy = createdBy;
        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { crNo: { contains: search, mode: 'insensitive' } },
            ];
        }
        const scopeWhere = await this.buildReadScopeWhere(userId);
        const finalWhere = scopeWhere ? { AND: [where, scopeWhere] } : where;
        const [data, total] = await Promise.all([
            this.prisma.change.findMany({
                where: finalWhere,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                include: {
                    creator: { select: { id: true, fullName: true } },
                    approvals: { select: { userId: true, vote: true } },
                },
            }),
            this.prisma.change.count({ where: finalWhere }),
        ]);
        return (0, pagination_dto_1.createPaginatedResult)(data, total, page, pageSize);
    }
    async findOne(id, userId) {
        const scopeWhere = userId ? await this.buildReadScopeWhere(userId) : null;
        const change = await this.prisma.change.findFirst({
            where: scopeWhere ? { AND: [{ id }, scopeWhere] } : { id },
            include: {
                creator: { select: { id: true, fullName: true, email: true } },
                orgUnit: { select: { id: true, name: true } },
                approvals: {
                    include: { user: { select: { id: true, fullName: true } } },
                    orderBy: { createdAt: 'asc' },
                },
                comments: {
                    include: { user: { select: { id: true, fullName: true } } },
                    orderBy: { createdAt: 'asc' },
                },
            },
        });
        if (!change) {
            throw new common_1.NotFoundException({ code: 'CHG_001', message: 'Change Request không tồn tại' });
        }
        return change;
    }
    async update(id, dto, actorId) {
        const change = await this.findOne(id, actorId);
        if (change.status !== 'DRAFT') {
            throw new common_1.BadRequestException({ code: 'CHG_002', message: 'Chỉ được sửa CR khi còn ở trạng thái DRAFT' });
        }
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.change.update({
                where: { id },
                data: {
                    ...dto,
                    scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
                },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: id,
                    action: 'UPDATED',
                    oldValue: { title: change.title },
                    newValue: { ...dto },
                    actorId,
                },
            });
            return result;
        });
        return updated;
    }
    async submit(id, actorId) {
        const change = await this.findOne(id, actorId);
        await this.workflow.assertCanTransition('CHANGE', change.status, 'SUBMITTED', actorId);
        const policy = await this.approval.getPolicy('CHANGE', change.typeCode);
        const updated = await this.prisma.$transaction(async (tx) => {
            const nextStatus = policy.autoApprove ? 'SCHEDULED' : 'SUBMITTED';
            const result = await tx.change.update({
                where: { id },
                data: {
                    status: nextStatus,
                    submittedAt: new Date(),
                },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: id,
                    action: 'STATUS_CHANGED',
                    oldValue: { status: change.status },
                    newValue: { status: nextStatus },
                    actorId,
                },
            });
            return result;
        });
        const eventKey = policy.autoApprove ? 'CHANGE_SCHEDULED' : 'CHANGE_SUBMITTED';
        this.eventEmitter.emit('change.submitted', { change: updated, actorId, autoApproved: policy.autoApprove, eventKey });
        return updated;
    }
    async vote(id, dto, actorId) {
        const change = await this.findOne(id, actorId);
        if (change.status !== 'SUBMITTED') {
            throw new common_1.BadRequestException('Chỉ có thể bỏ phiếu khi CR ở trạng thái SUBMITTED');
        }
        const policy = await this.approval.getPolicy('CHANGE', change.typeCode);
        if (!policy.approverPermission) {
            throw new common_1.ForbiddenException('Không có quyền phê duyệt change này');
        }
        const existingVote = change.approvals.find((a) => a.userId === actorId);
        if (existingVote?.vote) {
            throw new common_1.ConflictException({ code: 'CHG_003', message: 'Bạn đã bỏ phiếu cho CR này rồi' });
        }
        await this.prisma.$transaction(async (tx) => {
            if (existingVote) {
                await tx.changeApproval.update({
                    where: { changeId_userId: { changeId: id, userId: actorId } },
                    data: { vote: dto.vote, comment: dto.comment, votedAt: new Date() },
                });
            }
            else {
                await tx.changeApproval.create({
                    data: {
                        changeId: id,
                        userId: actorId,
                        vote: dto.vote,
                        comment: dto.comment,
                        votedAt: new Date(),
                    },
                });
            }
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: id,
                    action: dto.vote === 'APPROVE' ? 'APPROVED' : 'REJECTED',
                    newValue: { vote: dto.vote, comment: dto.comment },
                    actorId,
                },
            });
        });
        const result = await this.approval.evaluateVotes(id);
        let updated = await this.findOne(id, actorId);
        if (result === 'APPROVED' || result === 'REJECTED') {
            const nextStatus = result === 'APPROVED' ? 'APPROVED' : 'REJECTED';
            updated = await this.prisma.$transaction(async (tx) => {
                const r = await tx.change.update({
                    where: { id },
                    data: { status: nextStatus },
                    include: {
                        creator: { select: { id: true, fullName: true, email: true } },
                        orgUnit: { select: { id: true, name: true } },
                        approvals: { include: { user: { select: { id: true, fullName: true } } }, orderBy: { createdAt: 'asc' } },
                        comments: { include: { user: { select: { id: true, fullName: true } } }, orderBy: { createdAt: 'asc' } },
                    },
                });
                await tx.auditLog.create({
                    data: {
                        entityType: 'CHANGE',
                        entityId: id,
                        action: 'STATUS_CHANGED',
                        oldValue: { status: 'SUBMITTED' },
                        newValue: { status: nextStatus, reason: `Ket qua vote: ${result}` },
                    },
                });
                return r;
            });
            const eventKey = result === 'APPROVED' ? 'CHANGE_APPROVED' : 'CHANGE_REJECTED';
            this.eventEmitter.emit('change.vote_completed', { change: updated, result, eventKey });
        }
        return updated;
    }
    async schedule(id, dto, actorId) {
        const change = await this.findOne(id, actorId);
        await this.workflow.assertCanTransition('CHANGE', change.status, 'SCHEDULED', actorId);
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.change.update({
                where: { id },
                data: { status: 'SCHEDULED', scheduledAt: new Date(dto.scheduledAt) },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: id,
                    action: 'STATUS_CHANGED',
                    oldValue: { status: change.status },
                    newValue: { status: 'SCHEDULED', scheduledAt: dto.scheduledAt, note: dto.note },
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('change.scheduled', { change: updated, actorId });
        return updated;
    }
    async implement(id, actorId) {
        const change = await this.findOne(id, actorId);
        await this.workflow.assertCanTransition('CHANGE', change.status, 'IMPLEMENTING', actorId);
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.change.update({
                where: { id },
                data: { status: 'IMPLEMENTING' },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: id,
                    action: 'STATUS_CHANGED',
                    oldValue: { status: change.status },
                    newValue: { status: 'IMPLEMENTING' },
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('change.implementing', { change: updated, actorId });
        return updated;
    }
    async complete(id, dto, actorId) {
        const change = await this.findOne(id, actorId);
        await this.workflow.assertCanTransition('CHANGE', change.status, 'DONE', actorId);
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.change.update({
                where: { id },
                data: { status: 'DONE', implementedAt: new Date(), completedAt: new Date() },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'CHANGE',
                    entityId: id,
                    action: 'STATUS_CHANGED',
                    oldValue: { status: change.status },
                    newValue: { status: 'DONE', note: dto.note },
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('change.completed', { change: updated, actorId });
        return updated;
    }
    async addComment(changeId, dto, userId) {
        const change = await this.findOne(changeId, userId);
        await this.assertCanCommentOnChange(change, userId);
        return this.prisma.changeComment.create({
            data: { changeId, userId, content: dto.content },
            include: { user: { select: { id: true, fullName: true } } },
        });
    }
    async getAuditLog(changeId, userId) {
        await this.findOne(changeId, userId);
        return this.prisma.auditLog.findMany({
            where: { entityType: 'CHANGE', entityId: changeId },
            include: { actor: { select: { id: true, fullName: true } } },
            orderBy: { createdAt: 'asc' },
        });
    }
    async getCalendar(from, to, userId) {
        const scopeWhere = await this.buildReadScopeWhere(userId);
        return this.prisma.change.findMany({
            where: {
                ...(scopeWhere ?? {}),
                scheduledAt: {
                    gte: new Date(from),
                    lte: new Date(to),
                },
                status: { in: ['SCHEDULED', 'IMPLEMENTING', 'DONE'] },
            },
            include: {
                creator: { select: { id: true, fullName: true } },
                orgUnit: { select: { id: true, name: true } },
            },
            orderBy: { scheduledAt: 'asc' },
        });
    }
    async generateCrNo() {
        const prefix = await this.systemConfig.get('TICKET_PREFIX_CHANGE') ?? 'CR';
        const year = new Date().getFullYear();
        const count = await this.prisma.change.count({
            where: { crNo: { startsWith: `${prefix}-${year}-` } },
        });
        return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
    }
};
exports.ChangeService = ChangeService;
exports.ChangeService = ChangeService = ChangeService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        workflow_service_1.WorkflowService,
        approval_service_1.ApprovalService,
        system_config_service_1.SystemConfigService,
        permission_service_1.PermissionService,
        event_emitter_1.EventEmitter2])
], ChangeService);
//# sourceMappingURL=change.service.js.map