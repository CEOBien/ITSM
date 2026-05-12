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
var IncidentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IncidentService = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const workflow_service_1 = require("../../domain/workflow/workflow.service");
const sla_domain_service_1 = require("../../domain/sla/sla-domain.service");
const priority_service_1 = require("../../domain/priority/priority.service");
const system_config_service_1 = require("../../domain/config/system-config.service");
const assignment_group_service_1 = require("../assignment-group/assignment-group.service");
const permission_service_1 = require("../../domain/permission/permission.service");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
const promises_1 = require("fs/promises");
const fs_1 = require("fs");
const path = require("path");
let IncidentService = IncidentService_1 = class IncidentService {
    constructor(prisma, workflow, sla, priority, systemConfig, assignmentGroupService, permissionService, eventEmitter) {
        this.prisma = prisma;
        this.workflow = workflow;
        this.sla = sla;
        this.priority = priority;
        this.systemConfig = systemConfig;
        this.assignmentGroupService = assignmentGroupService;
        this.permissionService = permissionService;
        this.eventEmitter = eventEmitter;
        this.logger = new common_1.Logger(IncidentService_1.name);
    }
    async buildReadScopeWhere(userId) {
        const permissions = await this.permissionService.getUserPermissions(userId);
        if (permissions.has('incident:read:all')) {
            return null;
        }
        const orScopes = [];
        if (permissions.has('incident:read:own')) {
            orScopes.push({ createdBy: userId }, { assignedUserId: userId });
        }
        if (permissions.has('incident:read:group')) {
            const memberships = await this.prisma.assignmentGroupMember.findMany({
                where: { userId },
                select: { groupId: true },
            });
            const groupIds = memberships.map((m) => m.groupId);
            if (groupIds.length > 0) {
                orScopes.push({ assignedGroupId: { in: groupIds } });
            }
        }
        if (orScopes.length === 0) {
            return { id: '__NO_INCIDENT_ACCESS__' };
        }
        return { OR: orScopes };
    }
    async getUserGroupIds(userId) {
        const memberships = await this.prisma.assignmentGroupMember.findMany({
            where: { userId },
            select: { groupId: true },
        });
        return memberships.map((m) => m.groupId);
    }
    async assertCanCommentOnIncident(incident, userId) {
        const userGroupIds = await this.getUserGroupIds(userId);
        const canComment = await this.permissionService.can(userId, 'incident', 'comment', {
            ownerId: incident.createdBy,
            groupId: incident.assignedGroupId ?? undefined,
            userGroupIds,
        });
        if (!canComment) {
            throw new common_1.ForbiddenException('Bạn không có quyền bình luận trên sự cố này');
        }
    }
    async assertUserCanAct(incident, actorId) {
        if (incident.assignedUserId === actorId)
            return;
        const globalPerms = await this.prisma.userRole.findMany({
            where: {
                userId: actorId,
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            include: {
                role: {
                    include: {
                        rolePermissions: {
                            include: { permission: true },
                            where: {
                                permission: {
                                    resource: 'incident',
                                    action: 'resolve',
                                    scope: 'all',
                                },
                            },
                        },
                    },
                },
            },
        });
        const hasGlobal = globalPerms.some((ur) => ur.role.rolePermissions.length > 0);
        if (hasGlobal)
            return;
        if (incident.assignedGroupId) {
            const member = await this.prisma.assignmentGroupMember.findUnique({
                where: { groupId_userId: { groupId: incident.assignedGroupId, userId: actorId } },
            });
            if (member)
                return;
        }
        throw new common_1.ForbiddenException('Bạn không phải thành viên nhóm xử lý của sự cố này');
    }
    async findDefaultGroup() {
        const code = await this.systemConfig.get('DEFAULT_ASSIGNMENT_GROUP_CODE') ?? 'SD_L1';
        const group = await this.prisma.assignmentGroup.findFirst({
            where: { code, isActive: true },
            select: { id: true },
        });
        return group?.id ?? null;
    }
    async create(dto, creatorId) {
        const priorityCode = await this.priority.calculatePriority('INCIDENT', dto.impactCode, dto.urgencyCode);
        const { responseDue, resolutionDue } = await this.sla.calculateDueDates('INCIDENT', priorityCode, new Date());
        const ticketNo = await this.generateTicketNo();
        const assignedGroupId = dto.assignedGroupId ?? await this.findDefaultGroup();
        const incident = await this.prisma.$transaction(async (tx) => {
            const created = await tx.incident.create({
                data: {
                    ticketNo,
                    title: dto.title,
                    description: dto.description,
                    impactCode: dto.impactCode,
                    urgencyCode: dto.urgencyCode,
                    categoryCode: dto.categoryCode,
                    priorityCode,
                    assignedGroupId,
                    createdBy: creatorId,
                    status: 'NEW',
                    slaResponseDue: responseDue,
                    slaResolutionDue: resolutionDue,
                },
                include: { creator: { select: { id: true, fullName: true, email: true } } },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: created.id,
                    action: 'CREATED',
                    newValue: { status: 'NEW', ticketNo, priorityCode },
                    actorId: creatorId,
                },
            });
            return created;
        });
        this.eventEmitter.emit('incident.created', { incident, actorId: creatorId });
        return incident;
    }
    async findAll(filters, userId) {
        const { page, pageSize, status, priorityCode, categoryCode, assignedGroupId, assignedUserId, search } = filters;
        const where = {};
        if (status)
            where.status = status;
        if (priorityCode)
            where.priorityCode = priorityCode;
        if (categoryCode)
            where.categoryCode = categoryCode;
        if (assignedGroupId)
            where.assignedGroupId = assignedGroupId;
        if (assignedUserId)
            where.assignedUserId = assignedUserId;
        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { ticketNo: { contains: search, mode: 'insensitive' } },
            ];
        }
        const scopeWhere = await this.buildReadScopeWhere(userId);
        const finalWhere = scopeWhere
            ? { AND: [where, scopeWhere] }
            : where;
        const [data, total] = await Promise.all([
            this.prisma.incident.findMany({
                where: finalWhere,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: [{ priorityCode: 'asc' }, { createdAt: 'desc' }],
                include: {
                    assignedGroup: { select: { id: true, name: true } },
                    assignedUser: { select: { id: true, fullName: true, email: true } },
                    creator: { select: { id: true, fullName: true } },
                },
            }),
            this.prisma.incident.count({ where: finalWhere }),
        ]);
        return (0, pagination_dto_1.createPaginatedResult)(data, total, page, pageSize);
    }
    async findOne(id, userId) {
        const scopeWhere = userId ? await this.buildReadScopeWhere(userId) : null;
        const incident = await this.prisma.incident.findFirst({
            where: scopeWhere ? { AND: [{ id }, scopeWhere] } : { id },
            include: {
                assignedGroup: {
                    select: {
                        id: true, name: true, code: true,
                        members: { select: { userId: true, role: true } },
                    },
                },
                assignedUser: { select: { id: true, fullName: true, email: true } },
                creator: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        phone: true,
                        orgUnit: { select: { id: true, name: true, code: true, level: true } },
                    },
                },
                comments: {
                    include: { user: { select: { id: true, fullName: true } } },
                    orderBy: { createdAt: 'asc' },
                },
                attachments: true,
            },
        });
        if (!incident) {
            throw new common_1.NotFoundException({ code: 'INC_001', message: 'Incident không tồn tại' });
        }
        return incident;
    }
    async update(id, dto, actorId) {
        const incident = await this.findOne(id, actorId);
        if (incident.status === 'CLOSED') {
            throw new common_1.BadRequestException({ code: 'INC_003', message: 'Incident đã đóng, không thể cập nhật' });
        }
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incident.update({
                where: { id },
                data: { ...dto },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: id,
                    action: 'UPDATED',
                    oldValue: { title: incident.title },
                    newValue: { ...dto },
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('incident.updated', { incident: updated, actorId });
        return updated;
    }
    async assign(id, dto, actorId) {
        const incident = await this.findOne(id, actorId);
        const [newGroup, newUser] = await Promise.all([
            dto.assignedGroupId
                ? this.prisma.assignmentGroup.findUnique({ where: { id: dto.assignedGroupId }, select: { name: true } })
                : null,
            dto.assignedUserId
                ? this.prisma.user.findUnique({ where: { id: dto.assignedUserId }, select: { fullName: true } })
                : null,
        ]);
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incident.update({
                where: { id },
                data: {
                    assignedGroupId: dto.assignedGroupId,
                    assignedUserId: dto.assignedUserId ?? null,
                },
                include: { assignedGroup: { select: { id: true, name: true } } },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: id,
                    action: 'ASSIGNED',
                    oldValue: {
                        assignedGroupId: incident.assignedGroupId,
                        assignedGroupName: incident.assignedGroup?.name ?? null,
                    },
                    newValue: {
                        assignedGroupId: dto.assignedGroupId,
                        assignedGroupName: newGroup?.name ?? null,
                        assignedUserId: dto.assignedUserId ?? null,
                        assignedUserName: newUser?.fullName ?? null,
                        note: dto.note ?? null,
                    },
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('incident.assigned', {
            incident: updated,
            actorId,
            note: dto.note,
        });
        return updated;
    }
    async take(id, dto, actorId) {
        const incident = await this.findOne(id, actorId);
        if (incident.assignedGroupId) {
            const member = await this.prisma.assignmentGroupMember.findUnique({
                where: { groupId_userId: { groupId: incident.assignedGroupId, userId: actorId } },
            });
            if (!member) {
                throw new common_1.ForbiddenException('Bạn không phải thành viên nhóm xử lý của sự cố này');
            }
        }
        const actor = await this.prisma.user.findUnique({
            where: { id: actorId },
            select: { fullName: true },
        });
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incident.update({
                where: { id },
                data: {
                    assignedUserId: actorId,
                    status: incident.status === 'NEW' ? 'IN_PROGRESS' : incident.status,
                    firstResponseAt: incident.firstResponseAt ?? new Date(),
                },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: id,
                    action: 'TAKEN',
                    newValue: { assignedUserId: actorId, assignedUserName: actor?.fullName },
                    note: dto.note ?? null,
                    actorId,
                },
            });
            if (incident.status === 'NEW') {
                await tx.auditLog.create({
                    data: {
                        entityType: 'INCIDENT',
                        entityId: id,
                        action: 'STATUS_CHANGED',
                        oldValue: { status: 'NEW' },
                        newValue: { status: 'IN_PROGRESS' },
                        actorId,
                    },
                });
            }
            return result;
        });
        this.eventEmitter.emit('incident.taken', { incident: updated, actorId });
        return updated;
    }
    async transferGroup(id, dto, actorId) {
        const incident = await this.findOne(id, actorId);
        await this.assertUserCanAct(incident, actorId);
        const [oldGroup, newGroup] = await Promise.all([
            incident.assignedGroupId
                ? this.prisma.assignmentGroup.findUnique({ where: { id: incident.assignedGroupId }, select: { name: true } })
                : null,
            this.prisma.assignmentGroup.findUnique({ where: { id: dto.groupId }, select: { id: true, name: true } }),
        ]);
        if (!newGroup)
            throw new common_1.NotFoundException('Nhóm xử lý không tồn tại');
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incident.update({
                where: { id },
                data: {
                    assignedGroupId: dto.groupId,
                    assignedUserId: null,
                    status: 'NEW',
                },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: id,
                    action: 'TRANSFERRED',
                    oldValue: { assignedGroupId: incident.assignedGroupId, assignedGroupName: oldGroup?.name ?? null },
                    newValue: { assignedGroupId: dto.groupId, assignedGroupName: newGroup.name },
                    note: dto.note ?? null,
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('incident.transferred', { incident: updated, actorId, note: dto.note });
        return updated;
    }
    async transition(id, dto, actorId) {
        const incident = await this.findOne(id, actorId);
        await this.assertUserCanAct(incident, actorId);
        const workflowConfig = await this.workflow.assertCanTransition('INCIDENT', incident.status, dto.toStatus, actorId);
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incident.update({
                where: { id },
                data: { status: dto.toStatus },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: id,
                    action: 'STATUS_CHANGED',
                    oldValue: { status: incident.status },
                    newValue: { status: dto.toStatus },
                    note: dto.note ?? null,
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('incident.transitioned', {
            incident: updated,
            fromStatus: incident.status,
            toStatus: dto.toStatus,
            actorId,
            note: dto.note,
            notifyEventKey: workflowConfig.notifyEventKey,
        });
        return updated;
    }
    async resolve(id, dto, actorId) {
        const incident = await this.findOne(id, actorId);
        await this.assertUserCanAct(incident, actorId);
        await this.workflow.assertCanTransition('INCIDENT', incident.status, 'RESOLVED', actorId);
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incident.update({
                where: { id },
                data: {
                    status: 'RESOLVED',
                    resolvedAt: new Date(),
                    resolutionNote: dto.resolutionNote,
                },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: id,
                    action: 'STATUS_CHANGED',
                    oldValue: { status: incident.status },
                    newValue: { status: 'RESOLVED' },
                    note: dto.resolutionNote,
                    actorId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('incident.resolved', { incident: updated, actorId });
        return updated;
    }
    async addComment(incidentId, dto, userId) {
        const incident = await this.findOne(incidentId, userId);
        await this.assertCanCommentOnIncident(incident, userId);
        const comment = await this.prisma.$transaction(async (tx) => {
            const result = await tx.incidentComment.create({
                data: {
                    incidentId,
                    userId,
                    content: dto.content,
                    isInternal: dto.isInternal ?? false,
                },
                include: { user: { select: { id: true, fullName: true } } },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: incidentId,
                    action: 'COMMENTED',
                    newValue: { isInternal: dto.isInternal ?? false },
                    note: dto.content,
                    actorId: userId,
                },
            });
            return result;
        });
        this.eventEmitter.emit('incident.commented', { incidentId, comment, userId });
        return comment;
    }
    async getAuditLog(incidentId, userId) {
        await this.findOne(incidentId, userId);
        return this.prisma.auditLog.findMany({
            where: { entityType: 'INCIDENT', entityId: incidentId },
            include: { actor: { select: { id: true, fullName: true } } },
            orderBy: { createdAt: 'asc' },
        });
    }
    async uploadAttachment(incidentId, file, userId) {
        await this.findOne(incidentId, userId);
        const attachment = await this.prisma.incidentAttachment.create({
            data: {
                incidentId,
                fileName: file.originalname,
                fileSize: file.size,
                mimeType: file.mimetype,
                filePath: file.path,
                uploadedBy: userId,
            },
        });
        await this.prisma.auditLog.create({
            data: {
                entityType: 'INCIDENT',
                entityId: incidentId,
                action: 'UPDATED',
                newValue: { attachmentId: attachment.id, fileName: file.originalname, fileSize: file.size },
                note: `Đính kèm file: ${file.originalname}`,
                actorId: userId,
            },
        });
        return attachment;
    }
    async getAttachmentFile(incidentId, attachmentId, userId) {
        await this.findOne(incidentId, userId);
        const attachment = await this.prisma.incidentAttachment.findFirst({
            where: { id: attachmentId, incidentId },
        });
        if (!attachment) {
            throw new common_1.NotFoundException('File đính kèm không tồn tại');
        }
        const absolutePath = path.resolve(attachment.filePath);
        const allowedDir = path.resolve(process.cwd(), 'uploads', 'incidents', incidentId);
        const relative = path.relative(allowedDir, absolutePath);
        if (relative.startsWith('..') || path.isAbsolute(relative)) {
            this.logger.warn(`Từ chối tải file: path không nằm trong thư mục incident (${incidentId})`);
            throw new common_1.ForbiddenException('Đường dẫn file không hợp lệ');
        }
        try {
            await (0, promises_1.access)(absolutePath, fs_1.constants.R_OK);
        }
        catch {
            throw new common_1.NotFoundException('File không còn trên máy chủ');
        }
        return {
            absolutePath,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
        };
    }
    async deleteAttachment(incidentId, attachmentId, userId) {
        const incident = await this.findOne(incidentId, userId);
        await this.assertCanCommentOnIncident({ createdBy: incident.createdBy, assignedGroupId: incident.assignedGroupId }, userId);
        if (['RESOLVED', 'CLOSED'].includes(incident.status)) {
            throw new common_1.BadRequestException({
                code: 'INC_004',
                message: 'Không thể xóa đính kèm khi sự cố đã kết thúc hoặc đã đóng',
            });
        }
        const attachment = await this.prisma.incidentAttachment.findFirst({
            where: { id: attachmentId, incidentId },
        });
        if (!attachment) {
            throw new common_1.NotFoundException('File đính kèm không tồn tại');
        }
        const absolutePath = path.resolve(attachment.filePath);
        const allowedDir = path.resolve(process.cwd(), 'uploads', 'incidents', incidentId);
        const relative = path.relative(allowedDir, absolutePath);
        if (relative.startsWith('..') || path.isAbsolute(relative)) {
            this.logger.warn(`Từ chối xóa file: path không nằm trong thư mục incident (${incidentId})`);
            throw new common_1.ForbiddenException('Đường dẫn file không hợp lệ');
        }
        await this.prisma.$transaction(async (tx) => {
            await tx.incidentAttachment.delete({
                where: { id: attachmentId },
            });
            await tx.auditLog.create({
                data: {
                    entityType: 'INCIDENT',
                    entityId: incidentId,
                    action: 'UPDATED',
                    oldValue: { attachmentId: attachment.id, fileName: attachment.fileName },
                    note: `Xóa đính kèm: ${attachment.fileName}`,
                    actorId: userId,
                },
            });
        });
        try {
            await (0, promises_1.unlink)(absolutePath);
        }
        catch (err) {
            const code = err && typeof err === 'object' && 'code' in err ? err.code : undefined;
            if (code !== 'ENOENT') {
                this.logger.warn(`Không thể xóa file trên disk: ${absolutePath}`, err);
            }
        }
    }
    dedupeAvailableActions(actions) {
        const seen = new Set();
        const out = [];
        for (const a of actions) {
            const key = a.type === 'TRANSFER' ? 'TRANSFER' : a.type === 'TAKE' ? 'TAKE' : `TR:${a.toStatus ?? '_'}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            out.push(a);
        }
        return out;
    }
    async getAvailableActionsForUser(incidentId, userId) {
        const scopeWhere = await this.buildReadScopeWhere(userId);
        const incident = await this.prisma.incident.findFirst({
            where: scopeWhere ? { AND: [{ id: incidentId }, scopeWhere] } : { id: incidentId },
            select: { status: true, assignedUserId: true },
        });
        if (!incident)
            throw new common_1.NotFoundException('Incident không tồn tại');
        const isClosed = ['RESOLVED', 'CLOSED'].includes(incident.status);
        const transitions = await this.workflow.getAvailableActions('INCIDENT', incident.status, userId);
        const actions = [];
        let userCanAssign = false;
        for (const t of transitions) {
            if (t.requiredPermission?.includes('assign'))
                userCanAssign = true;
            if (t.toStatus === 'IN_PROGRESS' && !incident.assignedUserId) {
                actions.push({ type: 'TAKE', toStatus: 'IN_PROGRESS', label: 'Tiếp nhận xử lý' });
            }
            else {
                actions.push({ type: 'TRANSITION', toStatus: t.toStatus ?? undefined, label: t.label ?? t.toStatus ?? '' });
            }
        }
        if (!isClosed && userCanAssign) {
            actions.push({ type: 'TRANSFER', label: 'Chuyển nhóm' });
        }
        return this.dedupeAvailableActions(actions);
    }
    async generateTicketNo() {
        const prefix = await this.systemConfig.get('TICKET_PREFIX_INCIDENT') ?? 'INC';
        const year = new Date().getFullYear();
        const count = await this.prisma.incident.count({
            where: { ticketNo: { startsWith: `${prefix}-${year}-` } },
        });
        return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
    }
};
exports.IncidentService = IncidentService;
exports.IncidentService = IncidentService = IncidentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        workflow_service_1.WorkflowService,
        sla_domain_service_1.SlaDomainService,
        priority_service_1.PriorityService,
        system_config_service_1.SystemConfigService,
        assignment_group_service_1.AssignmentGroupService,
        permission_service_1.PermissionService,
        event_emitter_1.EventEmitter2])
], IncidentService);
//# sourceMappingURL=incident.service.js.map