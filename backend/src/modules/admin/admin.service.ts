import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { SlaDomainService } from '../../domain/sla/sla-domain.service';
import { ApprovalService } from '../../domain/approval/approval.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { CacheService } from '../../infra/redis/cache.service';

/**
 * AdminService — CRUD các bảng cấu hình: workflow, SLA, approval, notification
 * Sau mỗi cập nhật: xoá cache liên quan
 */
@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workflow: WorkflowService,
    private readonly sla: SlaDomainService,
    private readonly approval: ApprovalService,
    private readonly systemConfig: SystemConfigService,
    private readonly cache: CacheService,
  ) {}

  // ============ WORKFLOW CONFIG ============

  async getWorkflowConfigs(entityType?: string) {
    return this.prisma.workflowConfig.findMany({
      where: entityType ? { entityType } : {},
      orderBy: [{ entityType: 'asc' }, { fromStatus: 'asc' }],
    });
  }

  async updateWorkflowConfig(id: string, data: Partial<{
    requiredPermission: string;
    label: string;
    conditionFn: string | null;
    notifyEventKey: string | null;
    isActive: boolean;
  }>) {
    const config = await this.prisma.workflowConfig.findUnique({ where: { id } });
    if (!config) throw new NotFoundException('Workflow config không tồn tại');

    const updated = await this.prisma.workflowConfig.update({ where: { id }, data });
    await this.workflow.invalidateCache(config.entityType, config.fromStatus);
    return updated;
  }

  // ============ SLA RULES ============

  async getSlaRules() {
    return this.prisma.slaRule.findMany({ orderBy: [{ entityType: 'asc' }, { priorityCode: 'asc' }] });
  }

  async updateSlaRule(id: string, data: Partial<{
    responseMinutes: number;
    resolutionMinutes: number;
    escalateAfterMinutes: number;
    warningThresholdPct: number;
    isActive: boolean;
  }>) {
    const rule = await this.prisma.slaRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('SLA rule không tồn tại');

    const updated = await this.prisma.slaRule.update({ where: { id }, data });
    await this.sla.invalidateCache(rule.entityType, rule.priorityCode);
    return updated;
  }

  // ============ APPROVAL CONFIG ============

  async getApprovalConfigs() {
    return this.prisma.approvalConfig.findMany({ orderBy: { changeTypeCode: 'asc' } });
  }

  async updateApprovalConfig(id: string, data: Partial<{
    minApprovals: number;
    minRejections: number;
    autoApprove: boolean;
    timeoutHours: number | null;
    timeoutAction: string | null;
    isActive: boolean;
  }>) {
    const config = await this.prisma.approvalConfig.findUnique({ where: { id } });
    if (!config) throw new NotFoundException('Approval config không tồn tại');

    const updated = await this.prisma.approvalConfig.update({ where: { id }, data });
    await this.approval.invalidateCache(config.entityType, config.changeTypeCode);
    return updated;
  }

  // ============ SYSTEM CONFIGS ============

  async getSystemConfigs() {
    return this.prisma.systemConfig.findMany({ orderBy: { key: 'asc' } });
  }

  async updateSystemConfig(key: string, value: string, updatedBy: string) {
    await this.systemConfig.set(key, value, updatedBy);
    return { key, value };
  }

  // ============ LOOKUP VALUES ============

  async getLookupValues(groupCode?: string) {
    return this.prisma.lookupValue.findMany({
      where: groupCode ? { groupCode } : {},
      orderBy: [{ groupCode: 'asc' }, { orderIndex: 'asc' }],
    });
  }

  async createLookupValue(data: {
    groupCode: string;
    code: string;
    label: string;
    orderIndex?: number;
    color?: string;
  }) {
    const created = await this.prisma.lookupValue.create({ data });
    await this.cache.del(`lookup:${data.groupCode}`);
    return created;
  }

  // ============ ROLES & PERMISSIONS ============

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

  async createRole(data: { code: string; name: string; description?: string }) {
    const exists = await this.prisma.role.findUnique({ where: { code: data.code } });
    if (exists) throw new ConflictException('Mã role đã tồn tại');
    return this.prisma.role.create({ data: { ...data, isSystem: false } });
  }

  async updateRole(id: string, data: { name?: string; description?: string }) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Role không tồn tại');
    return this.prisma.role.update({ where: { id }, data });
  }

  async deleteRole(id: string) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Role không tồn tại');
    if (role.isSystem) throw new BadRequestException('Không thể xóa role hệ thống');
    return this.prisma.role.delete({ where: { id } });
  }

  /**
   * Gán danh sách permissions cho role (thay thế toàn bộ).
   * Xoá cache permission của tất cả user có role này.
   */
  async setRolePermissions(roleId: string, permissionIds: string[]) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role không tồn tại');

    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId } }),
      ...(permissionIds.length > 0
        ? [this.prisma.rolePermission.createMany({
            data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
            skipDuplicates: true,
          })]
        : []),
    ]);

    // Xoá cache của tất cả user có role này
    const userRoles = await this.prisma.userRole.findMany({
      where: { roleId },
      select: { userId: true },
    });
    await Promise.all(
      userRoles.map((ur) => this.cache.del(`permissions:${ur.userId}`)),
    );

    return this.prisma.role.findUnique({
      where: { id: roleId },
      include: { rolePermissions: { include: { permission: true } } },
    });
  }

  // ============ NOTIFICATION TEMPLATES ============

  async getNotificationTemplates() {
    return this.prisma.notificationTemplate.findMany({ orderBy: { code: 'asc' } });
  }

  async updateNotificationTemplate(code: string, data: Partial<{
    subjectTemplate: string | null;
    bodyTemplate: string;
    isActive: boolean;
  }>) {
    const tmpl = await this.prisma.notificationTemplate.findUnique({ where: { code } });
    if (!tmpl) throw new NotFoundException('Notification template không tồn tại');
    return this.prisma.notificationTemplate.update({ where: { code }, data });
  }

  // ============ NOTIFICATION RULES ============

  async getNotificationRules() {
    return this.prisma.notificationRule.findMany({
      orderBy: [{ eventCode: 'asc' }, { channel: 'asc' }],
    });
  }

  async updateNotificationRule(id: string, data: Partial<{ isActive: boolean; templateCode: string }>) {
    const rule = await this.prisma.notificationRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException('Notification rule không tồn tại');
    return this.prisma.notificationRule.update({ where: { id }, data });
  }
}
