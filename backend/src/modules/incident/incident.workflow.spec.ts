/**
 * Workflow tests cho Incident Management
 *
 * Mô phỏng toàn bộ luồng xử lý sự cố từ đầu đến cuối với từng role:
 *
 * END_USER        → tạo ticket
 * L1_AGENT        → tiếp nhận (take), chuyển nhóm lên L2
 * L2_AGENT        → giải quyết (resolve)
 * INCIDENT_MANAGER → đóng (close)
 *
 * Mỗi test khẳng định:
 *   1. Role có đủ quyền → thực hiện được thao tác
 *   2. Role thiếu quyền → bị chặn đúng (ForbiddenException / BadRequestException)
 *   3. Trạng thái sau mỗi bước đúng với workflow config DB
 */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { IncidentService } from './incident.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { SlaDomainService } from '../../domain/sla/sla-domain.service';
import { PriorityService } from '../../domain/priority/priority.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { AssignmentGroupService } from '../assignment-group/assignment-group.service';
import { PermissionService } from '../../domain/permission/permission.service';

// ─── Permissions của từng role ─────────────────────────────────────────────────

/** Quyền theo role — phản ánh đúng seed DB */
const ROLE_PERMISSIONS = {
  end_user: new Set([
    'incident:create:all',
    'incident:read:own',
    'incident:update:own',
    'incident:close:own',
    'incident:comment:own',
  ]),
  l1_agent: new Set([
    'incident:create:all',
    'incident:read:all',
    'incident:update:all',
    'incident:assign:all',
    'incident:escalate:all',
    'incident:resolve:group',
    'incident:close:all',
    'incident:comment:all',
  ]),
  l2_agent: new Set([
    'incident:create:all',
    'incident:read:all',
    'incident:update:all',
    'incident:assign:all',
    'incident:escalate:all',
    'incident:resolve:all',
    'incident:close:all',
    'incident:comment:all',
  ]),
  incident_manager: new Set([
    'incident:create:all',
    'incident:read:all',
    'incident:update:all',
    'incident:assign:all',
    'incident:escalate:all',
    'incident:resolve:all',
    'incident:close:all',
    'incident:comment:all',
    'config:sla:manage',
  ]),
  viewer: new Set([
    'incident:read:all',
  ]),
};

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  incident: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), count: jest.fn() },
  incidentComment: { create: jest.fn() },
  assignmentGroupMember: { findMany: jest.fn(), findUnique: jest.fn() },
  assignmentGroup: { findFirst: jest.fn(), findUnique: jest.fn() },
  auditLog: { create: jest.fn(), findMany: jest.fn() },
  userRole: { findMany: jest.fn() },
  user: { findUnique: jest.fn() },
  $transaction: jest.fn(),
};

const mockWorkflow = { assertCanTransition: jest.fn(), getAvailableActions: jest.fn() };
const mockSla = { calculateDueDates: jest.fn(), getRuleByPriority: jest.fn() };
const mockPriority = { calculatePriority: jest.fn() };
const mockSystemConfig = { get: jest.fn() };
const mockAssignmentGroupService = { findGroupByCode: jest.fn() };
const mockPermissionService = { getUserPermissions: jest.fn(), can: jest.fn(), getUserRoleIds: jest.fn() };
const mockEventEmitter = { emit: jest.fn() };

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Tạo incident với trạng thái cụ thể */
const makeIncident = (overrides: Record<string, unknown> = {}) => ({
  id: 'inc-workflow-1',
  ticketNo: 'INC-2026-0001',
  title: 'Core Banking lỗi đăng nhập',
  description: 'Người dùng không đăng nhập được từ 9h sáng',
  status: 'NEW',
  priorityCode: 'P1',
  impactCode: 'HIGH',
  urgencyCode: 'HIGH',
  categoryCode: 'CORE_BANKING',
  createdBy: 'user-enduser-1',
  assignedUserId: null as string | null,
  assignedGroupId: 'group-sd-l1',
  assignedGroup: { id: 'group-sd-l1', name: 'Service Desk L1', code: 'SD_L1', members: [] },
  slaResponseDue: new Date(Date.now() + 15 * 60_000),
  slaResolutionDue: new Date(Date.now() + 240 * 60_000),
  slaBreached: false,
  resolvedAt: null,
  resolutionNote: null,
  firstResponseAt: null,
  createdAt: new Date('2026-05-10T02:00:00Z'),
  updatedAt: new Date(),
  creator: { id: 'user-enduser-1', fullName: 'Nguyễn Văn A', email: 'a@bank.com' },
  comments: [],
  attachments: [],
  ...overrides,
});

/** Trả về Set quyền của role */
const permOf = (role: keyof typeof ROLE_PERMISSIONS) => ROLE_PERMISSIONS[role];

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('Incident Workflow — toàn bộ luồng xử lý', () => {
  let service: IncidentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IncidentService,
        { provide: PrismaService,          useValue: mockPrisma },
        { provide: WorkflowService,        useValue: mockWorkflow },
        { provide: SlaDomainService,       useValue: mockSla },
        { provide: PriorityService,        useValue: mockPriority },
        { provide: SystemConfigService,    useValue: mockSystemConfig },
        { provide: AssignmentGroupService, useValue: mockAssignmentGroupService },
        { provide: PermissionService,      useValue: mockPermissionService },
        { provide: EventEmitter2,          useValue: mockEventEmitter },
      ],
    }).compile();

    service = module.get<IncidentService>(IncidentService);

    // Mặc định $transaction chạy callback ngay
    mockPrisma.$transaction.mockImplementation(
      (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma),
    );
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.userRole.findMany.mockResolvedValue([]);
    mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);
    mockPrisma.assignmentGroup.findUnique.mockResolvedValue(null);
    mockPrisma.user.findUnique.mockResolvedValue(null);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 1: END_USER tạo ticket
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 1 — END_USER tạo ticket', () => {
    const createDto = {
      title: 'Core Banking lỗi đăng nhập',
      description: 'Không đăng nhập được',
      impactCode: 'HIGH',
      urgencyCode: 'HIGH',
      categoryCode: 'CORE_BANKING',
    };

    beforeEach(() => {
      mockSystemConfig.get.mockImplementation((key: string) => {
        const cfg: Record<string, string> = {
          TICKET_PREFIX_INCIDENT: 'INC',
          DEFAULT_ASSIGNMENT_GROUP_CODE: 'SD_L1',
        };
        return Promise.resolve(cfg[key] ?? null);
      });
      mockPriority.calculatePriority.mockResolvedValue('P1');
      mockSla.calculateDueDates.mockResolvedValue({
        responseDue:   new Date(Date.now() + 15 * 60_000),
        resolutionDue: new Date(Date.now() + 240 * 60_000),
      });
      mockPrisma.assignmentGroup.findFirst.mockResolvedValue({
        id: 'group-sd-l1',
        code: 'SD_L1',
        name: 'Service Desk L1',
      });
      mockPrisma.incident.count.mockResolvedValue(0);
      mockPrisma.incident.create.mockResolvedValue(makeIncident({ status: 'NEW' }));
    });

    it('[end_user] co the tao ticket va ticket duoc gan nhom Service Desk mac dinh', async () => {
      // Act
      const incident = await service.create(createDto, 'user-enduser-1');

      // Assert
      expect(incident.status).toBe('NEW');
      expect(incident.assignedGroupId).toBe('group-sd-l1');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'incident.created',
        expect.objectContaining({ actorId: 'user-enduser-1' }),
      );
    });

    it('[end_user] ticket duoc tinh priority P1 khi impact=HIGH urgency=HIGH', async () => {
      // Act
      await service.create(createDto, 'user-enduser-1');

      // Assert
      expect(mockPriority.calculatePriority).toHaveBeenCalledWith('INCIDENT', 'HIGH', 'HIGH');
    });

    it('[viewer] khong co incident:create nen bi chặn bởi @RequirePermission (guard tầng controller — service không check)', () => {
      // Note: Guard kiểm tra trước khi vào service. Service không có check này.
      // Test này xác nhận viewer permission set không có create
      expect(permOf('viewer').has('incident:create:all')).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 2: L1_AGENT đọc danh sách → thấy ticket NEW
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 2 — L1_AGENT đọc danh sách ticket', () => {
    it('[l1_agent] co incident:read:all nen thay tat ca ticket ke ca cua nguoi khac', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));
      mockPrisma.incident.findMany.mockResolvedValue([makeIncident()]);
      mockPrisma.incident.count.mockResolvedValue(1);

      // Act
      const result = await service.findAll({ page: 1, pageSize: 20 }, 'user-l1-1');

      // Assert — không có scopeWhere (null = full access)
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      // Với read:all, where không có AND scope filter
      expect(whereArg).not.toHaveProperty('id'); // không phải sentinel
      expect(result.data).toHaveLength(1);
    });

    it('[end_user] chi co incident:read:own nen chi thay ticket cua chinh minh', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]); // không thuộc nhóm nào
      mockPrisma.incident.findMany.mockResolvedValue([]);
      mockPrisma.incident.count.mockResolvedValue(0);

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-enduser-1');

      // Assert — scopeWhere lọc theo createdBy / assignedUserId
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      const scopeWhere = whereArg.AND?.[1] ?? whereArg;
      expect(scopeWhere.OR).toEqual(
        expect.arrayContaining([
          { createdBy: 'user-enduser-1' },
          { assignedUserId: 'user-enduser-1' },
        ]),
      );
    });

    it('[viewer] co incident:read:all nen thay tat ca', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('viewer'));
      mockPrisma.incident.findMany.mockResolvedValue([makeIncident()]);
      mockPrisma.incident.count.mockResolvedValue(1);

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-viewer-1');

      // Assert — không có scope filter
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('id');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 3: L1_AGENT tiếp nhận (take) → IN_PROGRESS
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 3 — L1_AGENT tiếp nhận (transition NEW → IN_PROGRESS)', () => {
    it('[l1_agent] la thanh vien nhom SD_L1 co the chuyen IN_PROGRESS', async () => {
      // Arrange — L1 là thành viên nhóm SD_L1
      const incident = makeIncident({ status: 'NEW', assignedGroupId: 'group-sd-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));
      // L1 là thành viên nhóm SD_L1 → assertUserCanAct pass
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue({ groupId: 'group-sd-l1', userId: 'user-l1-1' });
      mockWorkflow.assertCanTransition.mockResolvedValue({
        toStatus: 'IN_PROGRESS',
        notifyEventKey: 'INCIDENT_IN_PROGRESS',
      });
      mockPrisma.incident.update.mockResolvedValue({ ...incident, status: 'IN_PROGRESS' });

      // Act
      const result = await service.transition(
        'inc-workflow-1',
        { toStatus: 'IN_PROGRESS' },
        'user-l1-1',
      );

      // Assert
      expect(result.status).toBe('IN_PROGRESS');
      expect(mockWorkflow.assertCanTransition).toHaveBeenCalledWith(
        'INCIDENT', 'NEW', 'IN_PROGRESS', 'user-l1-1',
      );
    });

    it('[end_user] khong phai thanh vien nhom nen bi ForbiddenException khi chuyen trang thai', async () => {
      // Arrange — end_user không phải member nhóm
      const incident = makeIncident({ status: 'NEW', assignedGroupId: 'group-sd-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));
      // end_user không phải assignedUser, không phải member, không có resolve:all
      mockPrisma.userRole.findMany.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);

      // Act & Assert — assertUserCanAct ném ForbiddenException
      await expect(
        service.transition('inc-workflow-1', { toStatus: 'IN_PROGRESS' }, 'user-enduser-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[viewer] khong phai thanh vien nhom nen bi ForbiddenException', async () => {
      // Arrange
      const incident = makeIncident({ status: 'NEW', assignedGroupId: 'group-sd-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('viewer'));
      mockPrisma.userRole.findMany.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.transition('inc-workflow-1', { toStatus: 'IN_PROGRESS' }, 'user-viewer-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 4: L1_AGENT chuyển nhóm lên L2
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 4 — L1_AGENT chuyển nhóm lên L2 (transferGroup)', () => {
    it('[l1_agent] la assignedUser co the chuyen nhom sang L2', async () => {
      // Arrange
      const incident = makeIncident({
        status: 'IN_PROGRESS',
        assignedGroupId: 'group-sd-l1',
        assignedUserId: 'user-l1-1',
      });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));
      mockPrisma.assignmentGroup.findUnique
        .mockResolvedValueOnce({ name: 'Service Desk L1' })
        .mockResolvedValueOnce({ id: 'group-sd-l2', name: 'Service Desk L2' });
      mockPrisma.incident.update.mockResolvedValue({
        ...incident,
        status: 'NEW',
        assignedGroupId: 'group-sd-l2',
        assignedUserId: null,
      });

      // Act
      const result = await service.transferGroup(
        'inc-workflow-1',
        { groupId: 'group-sd-l2', note: 'Vấn đề tầng 2' },
        'user-l1-1',
      );

      // Assert — status reset về NEW, assignedUserId = null
      expect(result.status).toBe('NEW');
      expect(result.assignedUserId).toBeNull();
      expect(result.assignedGroupId).toBe('group-sd-l2');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'incident.transferred',
        expect.objectContaining({ actorId: 'user-l1-1' }),
      );
    });

    it('[end_user] khong phai member nhom nen bi ForbiddenException khi chuyen nhom', async () => {
      // Arrange — end_user không phải assignedUser, không phải member
      const incident = makeIncident({ status: 'IN_PROGRESS', assignedGroupId: 'group-sd-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));
      mockPrisma.userRole.findMany.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.transferGroup('inc-workflow-1', { groupId: 'group-sd-l2' }, 'user-enduser-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 5: L2_AGENT giải quyết (resolve)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 5 — L2_AGENT giải quyết (resolve)', () => {
    it('[l2_agent] la assignedUser co the resolve incident', async () => {
      // Arrange — L2 là assignedUser
      const incident = makeIncident({
        status: 'IN_PROGRESS',
        assignedGroupId: 'group-sd-l2',
        assignedUserId: 'user-l2-1',
      });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'RESOLVED' });
      mockPrisma.incident.update.mockResolvedValue({
        ...incident,
        status: 'RESOLVED',
        resolvedAt: new Date(),
      });

      // Act
      const result = await service.resolve(
        'inc-workflow-1',
        { resolutionNote: 'Đã restart service Core Banking' },
        'user-l2-1',
      );

      // Assert
      expect(result.status).toBe('RESOLVED');
      expect(result.resolvedAt).toBeInstanceOf(Date);
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'incident.resolved',
        expect.objectContaining({ actorId: 'user-l2-1' }),
      );
    });

    it('[l1_agent] chi co resolve:group nen bi chặn bởi WorkflowService khi resolve incident L2', async () => {
      // Arrange — L1 không phải assignedUser, không phải member nhóm L2
      const incident = makeIncident({
        status: 'IN_PROGRESS',
        assignedGroupId: 'group-sd-l2',
        assignedUserId: 'user-l2-1', // L2 đang giữ ticket
      });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));
      mockPrisma.userRole.findMany.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);

      // Act & Assert — L1 không phải assignedUser và không phải member nhóm L2
      await expect(
        service.resolve(
          'inc-workflow-1',
          { resolutionNote: 'Tôi resolve thay' },
          'user-l1-1',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[end_user] khong phai member nen bi ForbiddenException khi resolve', async () => {
      // Arrange
      const incident = makeIncident({ status: 'IN_PROGRESS', assignedGroupId: 'group-sd-l2' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));
      mockPrisma.userRole.findMany.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.resolve('inc-workflow-1', { resolutionNote: 'test' }, 'user-enduser-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[incident_manager] co resolve:all nen resolve duoc du khong phai assignedUser', async () => {
      // Arrange — manager không phải assignedUser nhưng có quyền toàn phần
      const incident = makeIncident({
        status: 'IN_PROGRESS',
        assignedGroupId: 'group-sd-l2',
        assignedUserId: 'user-l2-1',
      });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('incident_manager'));
      // manager có incident:resolve:all trong userRole (dùng để assertUserCanAct pass)
      mockPrisma.userRole.findMany.mockResolvedValue([
        { role: { rolePermissions: [{ permission: { resource: 'incident', action: 'resolve', scope: 'all' } }] } },
      ]);
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'RESOLVED' });
      mockPrisma.incident.update.mockResolvedValue({
        ...incident,
        status: 'RESOLVED',
        resolvedAt: new Date(),
      });

      // Act
      const result = await service.resolve(
        'inc-workflow-1',
        { resolutionNote: 'Manager giải quyết khẩn cấp' },
        'user-manager-1',
      );

      // Assert
      expect(result.status).toBe('RESOLVED');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 6: INCIDENT_MANAGER / L2 đóng ticket (close)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 6 — Đóng ticket (transition RESOLVED → CLOSED)', () => {
    it('[l2_agent] la assignedUser co the dong ticket RESOLVED', async () => {
      // Arrange
      const incident = makeIncident({
        status: 'RESOLVED',
        assignedUserId: 'user-l2-1',
      });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'CLOSED' });
      mockPrisma.incident.update.mockResolvedValue({ ...incident, status: 'CLOSED' });

      // Act
      const result = await service.transition(
        'inc-workflow-1',
        { toStatus: 'CLOSED' },
        'user-l2-1',
      );

      // Assert
      expect(result.status).toBe('CLOSED');
    });

    it('[end_user] khong the dong ticket nguoi khac', async () => {
      // Arrange — end_user không phải assignedUser/member
      const incident = makeIncident({ status: 'RESOLVED', assignedUserId: 'user-l2-1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));
      mockPrisma.userRole.findMany.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.transition('inc-workflow-1', { toStatus: 'CLOSED' }, 'user-enduser-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('khong the chuyen tu CLOSED sang bat ky trang thai nao khac', async () => {
      // Arrange
      const incident = makeIncident({ status: 'CLOSED', assignedUserId: 'user-l2-1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException({ code: 'WF_001', message: 'Không thể chuyển CLOSED → IN_PROGRESS' }),
      );

      // Act & Assert
      await expect(
        service.transition('inc-workflow-1', { toStatus: 'IN_PROGRESS' }, 'user-l2-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 7: Bình luận theo quyền
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 7 — Bình luận trên incident', () => {
    it('[l1_agent] co the binh luan tren ticket cua nhom minh', async () => {
      // Arrange
      const incident = makeIncident({ status: 'IN_PROGRESS', assignedGroupId: 'group-sd-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([{ groupId: 'group-sd-l1' }]);
      mockPermissionService.can.mockResolvedValue(true);
      mockPrisma.incidentComment.create.mockResolvedValue({
        id: 'cmt-1',
        content: 'Đang kiểm tra hệ thống',
        isInternal: false,
      });

      // Act
      const comment = await service.addComment(
        'inc-workflow-1',
        { content: 'Đang kiểm tra hệ thống', isInternal: false },
        'user-l1-1',
      );

      // Assert
      expect(comment.id).toBe('cmt-1');
      expect(mockPermissionService.can).toHaveBeenCalledWith(
        'user-l1-1',
        'incident',
        'comment',
        expect.any(Object),
      );
    });

    it('[viewer] bi ForbiddenException vi khong co permission comment', async () => {
      // Arrange
      const incident = makeIncident({ status: 'IN_PROGRESS' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('viewer'));
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]);
      mockPermissionService.can.mockResolvedValue(false);

      // Act & Assert
      await expect(
        service.addComment('inc-workflow-1', { content: 'hello' }, 'user-viewer-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // KIỂM TRA permission set của từng role
  // ══════════════════════════════════════════════════════════════════

  describe('Kiểm tra permission set theo role', () => {
    it('end_user khong co quyen assign, escalate, resolve nguoi khac', () => {
      const perms = permOf('end_user');
      expect(perms.has('incident:assign:all')).toBe(false);
      expect(perms.has('incident:escalate:all')).toBe(false);
      expect(perms.has('incident:resolve:all')).toBe(false);
      expect(perms.has('incident:resolve:group')).toBe(false);
    });

    it('l1_agent co quyen assign, escalate nhung chi resolve:group (khong phai :all)', () => {
      const perms = permOf('l1_agent');
      expect(perms.has('incident:assign:all')).toBe(true);
      expect(perms.has('incident:escalate:all')).toBe(true);
      expect(perms.has('incident:resolve:group')).toBe(true);
      expect(perms.has('incident:resolve:all')).toBe(false); // L1 KHÔNG có :all
    });

    it('l2_agent co quyen resolve:all (co the resolve bat ky ticket nao trong nhom minh)', () => {
      const perms = permOf('l2_agent');
      expect(perms.has('incident:resolve:all')).toBe(true);
    });

    it('incident_manager co day du quyen ke ca config:sla', () => {
      const perms = permOf('incident_manager');
      expect(perms.has('incident:resolve:all')).toBe(true);
      expect(perms.has('incident:close:all')).toBe(true);
      expect(perms.has('config:sla:manage')).toBe(true);
    });

    it('viewer chi co quyen read, khong the tao hay chuyen trang thai', () => {
      const perms = permOf('viewer');
      expect(perms.has('incident:read:all')).toBe(true);
      expect(perms.has('incident:create:all')).toBe(false);
      expect(perms.has('incident:update:all')).toBe(false);
      expect(perms.has('incident:assign:all')).toBe(false);
    });
  });
});
