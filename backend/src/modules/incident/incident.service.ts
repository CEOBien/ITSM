import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { SlaDomainService } from '../../domain/sla/sla-domain.service';
import { PriorityService } from '../../domain/priority/priority.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { AssignmentGroupService } from '../assignment-group/assignment-group.service';
import { PermissionService } from '../../domain/permission/permission.service';
import { createPaginatedResult } from '../../common/dto/pagination.dto';
import type {
  CreateIncidentDto,
  UpdateIncidentDto,
  AssignIncidentDto,
  TransitionIncidentDto,
  ResolveIncidentDto,
  TakeIncidentDto,
  TransferGroupDto,
  AddCommentDto,
  AvailableActionDto,
  IncidentFilterDto,
} from './dto/incident.dto';
import type { Prisma } from '@prisma/client';
import { access, unlink } from 'fs/promises';
import { constants as fsConstants } from 'fs';
import * as path from 'path';

/**
 * IncidentService — toàn bộ business logic quản lý sự cố
 * Giao tiếp với WorkflowService, SlaService, PriorityService
 * Emit event cho module khác (notification, audit-log) thay vì gọi trực tiếp
 */
@Injectable()
export class IncidentService {
  private readonly logger = new Logger(IncidentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly workflow: WorkflowService,
    private readonly sla: SlaDomainService,
    private readonly priority: PriorityService,
    private readonly systemConfig: SystemConfigService,
    private readonly assignmentGroupService: AssignmentGroupService,
    private readonly permissionService: PermissionService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private async buildReadScopeWhere(userId: string): Promise<Prisma.IncidentWhereInput | null> {
    const permissions = await this.permissionService.getUserPermissions(userId);
    if (permissions.has('incident:read:all')) {
      return null;
    }

    const orScopes: Prisma.IncidentWhereInput[] = [];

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

  private async getUserGroupIds(userId: string): Promise<string[]> {
    const memberships = await this.prisma.assignmentGroupMember.findMany({
      where: { userId },
      select: { groupId: true },
    });
    return memberships.map((m) => m.groupId);
  }

  private async assertCanCommentOnIncident(
    incident: { createdBy: string; assignedGroupId: string | null },
    userId: string,
  ): Promise<void> {
    const userGroupIds = await this.getUserGroupIds(userId);
    const canComment = await this.permissionService.can(userId, 'incident', 'comment', {
      ownerId: incident.createdBy,
      groupId: incident.assignedGroupId ?? undefined,
      userGroupIds,
    });
    if (!canComment) {
      throw new ForbiddenException('Bạn không có quyền bình luận trên sự cố này');
    }
  }

  /**
   * Kiểm tra user có quyền xử lý incident hay không:
   * - Là thành viên của nhóm được phân công, HOẶC
   * - Là assignedUser, HOẶC
   * - Có permission incident:resolve:all (admin/manager)
   */
  private async assertUserCanAct(incident: { assignedGroupId: string | null; assignedUserId: string | null }, actorId: string): Promise<void> {
    // Là người được phân công trực tiếp
    if (incident.assignedUserId === actorId) return;

    // Có permission toàn phần (admin, manager)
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
    if (hasGlobal) return;

    // Là thành viên nhóm được phân công
    if (incident.assignedGroupId) {
      const member = await this.prisma.assignmentGroupMember.findUnique({
        where: { groupId_userId: { groupId: incident.assignedGroupId, userId: actorId } },
      });
      if (member) return;
    }

    throw new ForbiddenException('Bạn không phải thành viên nhóm xử lý của sự cố này');
  }

  /**
   * Tìm nhóm Service Desk mặc định (config key: DEFAULT_ASSIGNMENT_GROUP_CODE)
   */
  private async findDefaultGroup(): Promise<string | null> {
    const code = await this.systemConfig.get('DEFAULT_ASSIGNMENT_GROUP_CODE') ?? 'SD_L1';
    const group = await this.prisma.assignmentGroup.findFirst({
      where: { code, isActive: true },
      select: { id: true },
    });
    return group?.id ?? null;
  }

  /**
   * Tạo incident mới.
   * Tự động tính priority từ impact x urgency matrix.
   * Tự động tính sla_due theo policy tương ứng.
   */
  async create(dto: CreateIncidentDto, creatorId: string) {
    const priorityCode = await this.priority.calculatePriority(
      'INCIDENT',
      dto.impactCode,
      dto.urgencyCode,
    );

    const { responseDue, resolutionDue } = await this.sla.calculateDueDates(
      'INCIDENT',
      priorityCode,
      new Date(),
    );

    const ticketNo = await this.generateTicketNo();
    // Mặc định phân công cho nhóm Service Desk nếu không chỉ định cụ thể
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

  /**
   * Lấy danh sách incident có filter và phân trang
   */
  async findAll(filters: IncidentFilterDto, userId: string) {
    const { page, pageSize, status, priorityCode, categoryCode, assignedGroupId, assignedUserId, search } = filters;

    const where: Prisma.IncidentWhereInput = {};
    if (status) where.status = status;
    if (priorityCode) where.priorityCode = priorityCode;
    if (categoryCode) where.categoryCode = categoryCode;
    if (assignedGroupId) where.assignedGroupId = assignedGroupId;
    if (assignedUserId) where.assignedUserId = assignedUserId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { ticketNo: { contains: search, mode: 'insensitive' } },
      ];
    }

    const scopeWhere = await this.buildReadScopeWhere(userId);
    const finalWhere: Prisma.IncidentWhereInput = scopeWhere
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

    return createPaginatedResult(data, total, page, pageSize);
  }

  /**
   * Lay chi tiet mot incident theo ID
   */
  async findOne(id: string, userId?: string) {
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
      throw new NotFoundException({ code: 'INC_001', message: 'Incident không tồn tại' });
    }

    return incident;
  }

  /**
   * Cap nhat thong tin incident (chi cho phep khi chua dong)
   */
  async update(id: string, dto: UpdateIncidentDto, actorId: string) {
    const incident = await this.findOne(id, actorId);

    if (incident.status === 'CLOSED') {
      throw new BadRequestException({ code: 'INC_003', message: 'Incident đã đóng, không thể cập nhật' });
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

  /**
   * Phân công incident cho nhóm/người cụ thể
   */
  async assign(id: string, dto: AssignIncidentDto, actorId: string) {
    const incident = await this.findOne(id, actorId);

    // Lấy tên nhóm/người để lưu vào audit log (human-readable)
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

  /**
   * Cán bộ tiếp nhận xử lý — tự phân công cho mình và chuyển IN_PROGRESS
   */
  async take(id: string, dto: TakeIncidentDto, actorId: string) {
    const incident = await this.findOne(id, actorId);

    // Phải là thành viên nhóm được phân công
    if (incident.assignedGroupId) {
      const member = await this.prisma.assignmentGroupMember.findUnique({
        where: { groupId_userId: { groupId: incident.assignedGroupId, userId: actorId } },
      });
      if (!member) {
        throw new ForbiddenException('Bạn không phải thành viên nhóm xử lý của sự cố này');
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

  /**
   * Chuyển nhóm xử lý sang nhóm khác (khi Service Desk chuyển leo thang)
   */
  async transferGroup(id: string, dto: TransferGroupDto, actorId: string) {
    const incident = await this.findOne(id, actorId);
    await this.assertUserCanAct(incident, actorId);

    const [oldGroup, newGroup] = await Promise.all([
      incident.assignedGroupId
        ? this.prisma.assignmentGroup.findUnique({ where: { id: incident.assignedGroupId }, select: { name: true } })
        : null,
      this.prisma.assignmentGroup.findUnique({ where: { id: dto.groupId }, select: { id: true, name: true } }),
    ]);

    if (!newGroup) throw new NotFoundException('Nhóm xử lý không tồn tại');

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.incident.update({
        where: { id },
        data: {
          assignedGroupId: dto.groupId,
          assignedUserId: null, // reset người xử lý khi đổi nhóm
          status: 'NEW', // chuyển lại NEW để nhóm mới tiếp nhận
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

  /**
   * Chuyển trạng thái incident — dùng WorkflowService để kiểm tra
   */
  async transition(id: string, dto: TransitionIncidentDto, actorId: string) {
    const incident = await this.findOne(id, actorId);
    await this.assertUserCanAct(incident, actorId);

    const workflowConfig = await this.workflow.assertCanTransition(
      'INCIDENT',
      incident.status,
      dto.toStatus,
      actorId,
    );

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

  /**
   * Giải quyết incident — cập nhật resolution note và trạng thái
   */
  async resolve(id: string, dto: ResolveIncidentDto, actorId: string) {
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

  /**
   * Them binh luan vao incident
   */
  async addComment(incidentId: string, dto: AddCommentDto, userId: string) {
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

  /**
   * Lay lich su audit log cua incident
   */
  async getAuditLog(incidentId: string, userId: string) {
    await this.findOne(incidentId, userId);

    return this.prisma.auditLog.findMany({
      where: { entityType: 'INCIDENT', entityId: incidentId },
      include: { actor: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Luu file dinh kem vao DB sau khi multer da ghi file len disk
   */
  async uploadAttachment(incidentId: string, file: Express.Multer.File, userId: string) {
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

  /**
   * Lay file dinh kem de stream tai xuong — path phai nam trong uploads/incidents/:incidentId
   */
  async getAttachmentFile(
    incidentId: string,
    attachmentId: string,
    userId: string,
  ): Promise<{ absolutePath: string; fileName: string; mimeType: string }> {
    await this.findOne(incidentId, userId);

    const attachment = await this.prisma.incidentAttachment.findFirst({
      where: { id: attachmentId, incidentId },
    });

    if (!attachment) {
      throw new NotFoundException('File đính kèm không tồn tại');
    }

    const absolutePath = path.resolve(attachment.filePath);
    const allowedDir = path.resolve(process.cwd(), 'uploads', 'incidents', incidentId);
    const relative = path.relative(allowedDir, absolutePath);

    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      this.logger.warn(`Từ chối tải file: path không nằm trong thư mục incident (${incidentId})`);
      throw new ForbiddenException('Đường dẫn file không hợp lệ');
    }

    try {
      await access(absolutePath, fsConstants.R_OK);
    } catch {
      throw new NotFoundException('File không còn trên máy chủ');
    }

    return {
      absolutePath,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
    };
  }

  /**
   * Xóa file đính kèm — kiểm tra quyền bình luận, path an toàn như getAttachmentFile,
   * xóa bản ghi + audit trong transaction, sau đó xóa file trên disk.
   */
  async deleteAttachment(incidentId: string, attachmentId: string, userId: string): Promise<void> {
    const incident = await this.findOne(incidentId, userId);
    await this.assertCanCommentOnIncident(
      { createdBy: incident.createdBy, assignedGroupId: incident.assignedGroupId },
      userId,
    );
    if (['RESOLVED', 'CLOSED'].includes(incident.status)) {
      throw new BadRequestException({
        code: 'INC_004',
        message: 'Không thể xóa đính kèm khi sự cố đã kết thúc hoặc đã đóng',
      });
    }

    const attachment = await this.prisma.incidentAttachment.findFirst({
      where: { id: attachmentId, incidentId },
    });
    if (!attachment) {
      throw new NotFoundException('File đính kèm không tồn tại');
    }

    const absolutePath = path.resolve(attachment.filePath);
    const allowedDir = path.resolve(process.cwd(), 'uploads', 'incidents', incidentId);
    const relative = path.relative(allowedDir, absolutePath);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      this.logger.warn(`Từ chối xóa file: path không nằm trong thư mục incident (${incidentId})`);
      throw new ForbiddenException('Đường dẫn file không hợp lệ');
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
      await unlink(absolutePath);
    } catch (err: unknown) {
      const code = err && typeof err === 'object' && 'code' in err ? (err as NodeJS.ErrnoException).code : undefined;
      if (code !== 'ENOENT') {
        this.logger.warn(`Không thể xóa file trên disk: ${absolutePath}`, err);
      }
    }
  }

  /**
   * Gộp action trùng ý nghĩa (nhiều dòng workflow cùng toStatus trong DB)
   * để UI chỉ hiển thị một nút mỗi hành động / mỗi trạng thái đích.
   */
  private dedupeAvailableActions(actions: AvailableActionDto[]): AvailableActionDto[] {
    const seen = new Set<string>();
    const out: AvailableActionDto[] = [];
    for (const a of actions) {
      const key =
        a.type === 'TRANSFER' ? 'TRANSFER' : a.type === 'TAKE' ? 'TAKE' : `TR:${a.toStatus ?? '_'}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(a);
    }
    return out;
  }

  /**
   * Trả về danh sách action khả dụng cho user tại trạng thái hiện tại của incident.
   * Dùng để render button trên UI theo đúng phase — không hardcode trên frontend.
   *
   * Logic:
   * - Lấy workflow transitions hợp lệ từ DB (đã lọc theo quyền của user)
   * - Neu transition -> IN_PROGRESS va chua co nguoi nhan -> doi sang TAKE action
   * - Them TRANSFER action neu chua dong va user co quyen incident:assign:all
   */
  async getAvailableActionsForUser(incidentId: string, userId: string): Promise<AvailableActionDto[]> {
    const scopeWhere = await this.buildReadScopeWhere(userId);
    const incident = await this.prisma.incident.findFirst({
      where: scopeWhere ? { AND: [{ id: incidentId }, scopeWhere] } : { id: incidentId },
      select: { status: true, assignedUserId: true },
    });

    if (!incident) throw new NotFoundException('Incident không tồn tại');

    const isClosed = ['RESOLVED', 'CLOSED'].includes(incident.status);
    const transitions = await this.workflow.getAvailableActions('INCIDENT', incident.status, userId);

    const actions: AvailableActionDto[] = [];
    let userCanAssign = false;

    for (const t of transitions) {
      if (t.requiredPermission?.includes('assign')) userCanAssign = true;

      if (t.toStatus === 'IN_PROGRESS' && !incident.assignedUserId) {
        // Chưa có người nhận -> nút TAKE (tự phân công + chuyển IN_PROGRESS)
        actions.push({ type: 'TAKE', toStatus: 'IN_PROGRESS', label: 'Tiếp nhận xử lý' });
      } else {
        actions.push({ type: 'TRANSITION', toStatus: t.toStatus ?? undefined, label: t.label ?? t.toStatus ?? '' });
      }
    }

    // Chuyển nhóm: chỉ hiện khi chưa đóng và có quyền assign
    if (!isClosed && userCanAssign) {
      actions.push({ type: 'TRANSFER', label: 'Chuyển nhóm' });
    }

    return this.dedupeAvailableActions(actions);
  }

  /**
   * Sinh ma ticket tu dong: INC-2026-0001
   */
  private async generateTicketNo(): Promise<string> {
    const prefix = await this.systemConfig.get('TICKET_PREFIX_INCIDENT') ?? 'INC';
    const year = new Date().getFullYear();
    const count = await this.prisma.incident.count({
      where: { ticketNo: { startsWith: `${prefix}-${year}-` } },
    });
    return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
  }
}
