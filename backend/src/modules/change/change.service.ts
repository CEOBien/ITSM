import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { ApprovalService } from '../../domain/approval/approval.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';
import { createPaginatedResult } from '../../common/dto/pagination.dto';
import type {
  AddChangeCommentDto,
  ChangeAvailableActionDto,
  ChangeFilterDto,
  CompleteChangeDto,
  CreateChangeDto,
  ScheduleChangeDto,
  UpdateChangeDto,
  VoteChangeDto,
} from './dto/change.dto';
import type { Prisma } from '@prisma/client';

/**
 * ChangeService — toàn bộ business logic quản lý Change Request
 * Approval flow, scheduling, implementation dựa trên config DB
 */
@Injectable()
export class ChangeService {
  private readonly logger = new Logger(ChangeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly workflow: WorkflowService,
    private readonly approval: ApprovalService,
    private readonly systemConfig: SystemConfigService,
    private readonly permissionService: PermissionService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private async getUserOrgUnitId(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { orgUnitId: true },
    });
    return user?.orgUnitId ?? null;
  }

  private async buildReadScopeWhere(userId: string): Promise<Prisma.ChangeWhereInput | null> {
    const permissions = await this.permissionService.getUserPermissions(userId);
    if (permissions.has('change:read:all')) return null;

    const orScopes: Prisma.ChangeWhereInput[] = [];

    if (permissions.has('change:read:own')) {
      orScopes.push({ createdBy: userId }, { approvals: { some: { userId } } });
    }

    if (permissions.has('change:read:group')) {
      const orgUnitId = await this.getUserOrgUnitId(userId);
      if (orgUnitId) orScopes.push({ orgUnitId });
    }

    if (orScopes.length === 0) return { id: '__NO_CHANGE_ACCESS__' };
    return { OR: orScopes };
  }

  private async assertCanCommentOnChange(
    change: { createdBy: string; orgUnitId: string | null },
    userId: string,
  ): Promise<void> {
    const userOrgUnitId = await this.getUserOrgUnitId(userId);
    const canComment = await this.permissionService.can(userId, 'change', 'comment', {
      ownerId: change.createdBy,
      groupId: change.orgUnitId ?? undefined,
      userGroupIds: userOrgUnitId ? [userOrgUnitId] : [],
    });
    if (!canComment) {
      throw new ForbiddenException('Bạn không có quyền bình luận trên Change Request này');
    }
  }

  async getAvailableActionsForUser(changeId: string, userId: string): Promise<ChangeAvailableActionDto[]> {
    const change = await this.findOne(changeId, userId);
    const transitions = await this.workflow.getAvailableActions('CHANGE', change.status, userId);
    return transitions.map((t) => ({
      toStatus: t.toStatus ?? undefined,
      label: t.label ?? t.toStatus ?? undefined,
    }));
  }

  /**
   * Tao Change Request moi
   */
  async create(dto: CreateChangeDto, creatorId: string) {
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

  /**
   * Lấy danh sách change request với filter
   */
  async findAll(filters: ChangeFilterDto, userId: string) {
    const { page, pageSize, status, typeCode, riskLevel, createdBy, search } = filters;

    const where: Prisma.ChangeWhereInput = {};
    if (status) where.status = status;
    if (typeCode) where.typeCode = typeCode;
    if (riskLevel) where.riskLevel = riskLevel;
    if (createdBy) where.createdBy = createdBy;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { crNo: { contains: search, mode: 'insensitive' } },
      ];
    }

    const scopeWhere = await this.buildReadScopeWhere(userId);
    const finalWhere: Prisma.ChangeWhereInput = scopeWhere ? { AND: [where, scopeWhere] } : where;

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

    return createPaginatedResult(data, total, page, pageSize);
  }

  /**
   * Lay chi tiet change request
   */
  async findOne(id: string, userId?: string) {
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
      throw new NotFoundException({ code: 'CHG_001', message: 'Change Request không tồn tại' });
    }

    return change;
  }

  /**
   * Cap nhat CR (chi cho phep khi DRAFT)
   */
  async update(id: string, dto: UpdateChangeDto, actorId: string) {
    const change = await this.findOne(id, actorId);

    if (change.status !== 'DRAFT') {
      throw new BadRequestException({ code: 'CHG_002', message: 'Chỉ được sửa CR khi còn ở trạng thái DRAFT' });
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

  /**
   * Nộp CR để CAB xem xét
   * STANDARD change: tự động chuyển SCHEDULED
   */
  async submit(id: string, actorId: string) {
    const change = await this.findOne(id, actorId);

    await this.workflow.assertCanTransition('CHANGE', change.status, 'SUBMITTED', actorId);

    const policy = await this.approval.getPolicy('CHANGE', change.typeCode);

    const updated = await this.prisma.$transaction(async (tx) => {
      // Nếu STANDARD: tự động chuyển sang SCHEDULED luôn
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

  /**
   * CAB member bỏ phiếu phê duyệt hoặc từ chối CR
   */
  async vote(id: string, dto: VoteChangeDto, actorId: string) {
    const change = await this.findOne(id, actorId);

    if (change.status !== 'SUBMITTED') {
      throw new BadRequestException('Chỉ có thể bỏ phiếu khi CR ở trạng thái SUBMITTED');
    }

    // Kiểm tra quyền vote
    const policy = await this.approval.getPolicy('CHANGE', change.typeCode);
    if (!policy.approverPermission) {
      throw new ForbiddenException('Không có quyền phê duyệt change này');
    }

    // Kiểm tra đã vote chưa
    const existingVote = change.approvals.find((a) => a.userId === actorId);
    if (existingVote?.vote) {
      throw new ConflictException({ code: 'CHG_003', message: 'Bạn đã bỏ phiếu cho CR này rồi' });
    }

    await this.prisma.$transaction(async (tx) => {
      if (existingVote) {
        await tx.changeApproval.update({
          where: { changeId_userId: { changeId: id, userId: actorId } },
          data: { vote: dto.vote, comment: dto.comment, votedAt: new Date() },
        });
      } else {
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

    // Kiểm tra kết quả vote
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
            // actorId null = hanh dong tu dong cua he thong
          },
        });

        return r;
      });

      const eventKey = result === 'APPROVED' ? 'CHANGE_APPROVED' : 'CHANGE_REJECTED';
      this.eventEmitter.emit('change.vote_completed', { change: updated, result, eventKey });
    }

    return updated;
  }

  /**
   * Lên lịch triển khai
   */
  async schedule(id: string, dto: ScheduleChangeDto, actorId: string) {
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

  /**
   * Bắt đầu triển khai
   */
  async implement(id: string, actorId: string) {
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

  /**
   * Hoàn thành change
   */
  async complete(id: string, dto: CompleteChangeDto, actorId: string) {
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

  /**
   * Thêm bình luận vào CR
   */
  async addComment(changeId: string, dto: AddChangeCommentDto, userId: string) {
    const change = await this.findOne(changeId, userId);
    await this.assertCanCommentOnChange(change, userId);

    return this.prisma.changeComment.create({
      data: { changeId, userId, content: dto.content },
      include: { user: { select: { id: true, fullName: true } } },
    });
  }

  /**
   * Lấy lịch sử audit log của CR
   */
  async getAuditLog(changeId: string, userId: string) {
    await this.findOne(changeId, userId);

    return this.prisma.auditLog.findMany({
      where: { entityType: 'CHANGE', entityId: changeId },
      include: { actor: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Lấy lịch change theo tuần/tháng (cho Change Calendar)
   */
  async getCalendar(from: string, to: string, userId: string) {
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

  private async generateCrNo(): Promise<string> {
    const prefix = await this.systemConfig.get('TICKET_PREFIX_CHANGE') ?? 'CR';
    const year = new Date().getFullYear();
    const count = await this.prisma.change.count({
      where: { crNo: { startsWith: `${prefix}-${year}-` } },
    });
    return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
  }
}
