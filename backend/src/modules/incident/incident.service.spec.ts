/**
 * Unit tests cho IncidentService
 * Kiểm tra: đọc theo scope quyền, tạo incident, gán nhóm, chuyển trạng thái,
 * giải quyết, bình luận, và lấy danh sách action khả dụng.
 */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { IncidentService } from './incident.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { SlaDomainService } from '../../domain/sla/sla-domain.service';
import { PriorityService } from '../../domain/priority/priority.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { AssignmentGroupService } from '../assignment-group/assignment-group.service';
import { PermissionService } from '../../domain/permission/permission.service';
import * as path from 'path';
import * as fsPromises from 'fs/promises';

// ─── Mock factories ────────────────────────────────────────────────────────────

const mockPrisma = {
  incident: {
    findMany:   jest.fn(),
    findUnique: jest.fn(),
    findFirst:  jest.fn(),
    create:     jest.fn(),
    update:     jest.fn(),
    count:      jest.fn(),
  },
  incidentComment: {
    create:  jest.fn(),
    findMany: jest.fn(),
  },
  incidentAttachment: {
    findFirst: jest.fn(),
    delete: jest.fn(),
  },
  assignmentGroupMember: {
    findMany:   jest.fn(),
    findUnique: jest.fn(),
  },
  assignmentGroup: {
    findFirst:  jest.fn(),
    findUnique: jest.fn(),
  },
  auditLog: {
    create:  jest.fn(),
    findMany: jest.fn(),
  },
  userRole: {
    findMany: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
  $transaction: jest.fn(),
};

const mockWorkflow = {
  assertCanTransition: jest.fn(),
  getAvailableActions: jest.fn(),
};

const mockSla = {
  calculateDueDates: jest.fn(),
  getRuleByPriority: jest.fn(),
};

const mockPriority = {
  calculatePriority: jest.fn(),
};

const mockSystemConfig = {
  get: jest.fn(),
};

const mockAssignmentGroupService = {
  findGroupByCode: jest.fn(),
};

const mockPermissionService = {
  getUserPermissions: jest.fn(),
  can: jest.fn(),
  getUserRoleIds: jest.fn(),
};

const mockEventEmitter = {
  emit: jest.fn(),
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const buildIncident = (overrides: Record<string, unknown> = {}) => ({
  id: 'inc-1',
  ticketNo: 'INC-2026-0001',
  title: 'Server bị treo',
  description: 'Server không phản hồi',
  status: 'NEW',
  priorityCode: 'P2',
  impactCode: 'HIGH',
  urgencyCode: 'MEDIUM',
  createdBy: 'user-creator',
  assignedUserId: null as string | null,
  assignedGroupId: 'group-sd-l1',
  responseDue: new Date(Date.now() + 30 * 60_000),
  resolutionDue: new Date(Date.now() + 480 * 60_000),
  resolvedAt: null,
  closedAt: null,
  slaBreached: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const buildGroup = (overrides: Record<string, unknown> = {}) => ({
  id: 'group-sd-l1',
  code: 'SD_L1',
  name: 'Nhóm L1',
  isActive: true,
  ...overrides,
});

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('IncidentService', () => {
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

    // Mặc định assertUserCanAct: không có quyền global, không phải group member
    mockPrisma.userRole.findMany.mockResolvedValue([]);
    mockPrisma.assignmentGroupMember.findUnique.mockResolvedValue(null);
    mockPrisma.assignmentGroup.findUnique.mockResolvedValue(null);
    mockPrisma.user.findUnique.mockResolvedValue(null);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ══════════════════════════════════════════════════════════════════
  // buildReadScopeWhere — lọc incident theo scope quyền của user
  // ══════════════════════════════════════════════════════════════════

  describe('buildReadScopeWhere (thông qua findAll)', () => {
    const setupFindAll = () => {
      mockPrisma.incident.findMany.mockResolvedValue([]);
      mockPrisma.incident.count.mockResolvedValue(0);
    };

    it('phai tra ve null (no filter) khi user co incident:read:all', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:read:all']),
      );
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-manager');

      // Assert — findMany gọi với where = {} (null scope = không filter thêm)
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('createdBy');
      expect(whereArg).not.toHaveProperty('OR');
    });

    it('phai loc theo createdBy va assignedUserId khi chi co incident:read:own', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:read:own']),
      );
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]);
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-enduser');

      // Assert — scopeWhere được wrap trong AND[where, scopeWhere]
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      const scopeWhere = whereArg.AND?.[1] ?? whereArg;
      expect(scopeWhere.OR).toEqual(
        expect.arrayContaining([
          { createdBy: 'user-enduser' },
          { assignedUserId: 'user-enduser' },
        ]),
      );
    });

    it('phai loc theo assignedGroupId khi co incident:read:group', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:read:group']),
      );
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([
        { groupId: 'group-l1' },
        { groupId: 'group-l2' },
      ]);
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-l1');

      // Assert
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      const scopeWhere = whereArg.AND?.[1] ?? whereArg;
      expect(scopeWhere.OR).toEqual(
        expect.arrayContaining([
          { assignedGroupId: { in: ['group-l1', 'group-l2'] } },
        ]),
      );
    });

    it('phai chan truy cap hoan toan khi user khong co quyen doc nao', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set());
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]);
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-no-access');

      // Assert — scopeWhere là sentinel { id: '__NO_INCIDENT_ACCESS__' }
      const whereArg = mockPrisma.incident.findMany.mock.calls[0][0].where;
      const scopeWhere = whereArg.AND?.[1] ?? whereArg;
      expect(scopeWhere.id).toBe('__NO_INCIDENT_ACCESS__');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // findOne
  // ══════════════════════════════════════════════════════════════════

  describe('findOne', () => {
    it('phai throw NotFoundException khi incident khong ton tai', async () => {
      // Arrange — findOne dùng findFirst
      mockPrisma.incident.findFirst.mockResolvedValue(null);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));

      // Act & Assert
      await expect(service.findOne('inc-999', 'user-1')).rejects.toThrow(NotFoundException);
    });

    it('phai tra ve incident khi ton tai va user co quyen doc', async () => {
      // Arrange
      const incident = buildIncident();
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:read:all']),
      );

      // Act
      const result = await service.findOne('inc-1', 'user-manager');

      // Assert
      expect(result.id).toBe('inc-1');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // create — tạo sự cố mới
  // ══════════════════════════════════════════════════════════════════

  describe('create', () => {
    const dto = {
      title: 'Lỗi đăng nhập',
      description: 'Không vào được hệ thống',
      impactCode: 'HIGH',
      urgencyCode: 'HIGH',
      categoryCode: 'NETWORK',
    };

    beforeEach(() => {
      mockSystemConfig.get.mockImplementation((key: string) => {
        const configs: Record<string, string> = {
          TICKET_PREFIX_INCIDENT: 'INC',
          DEFAULT_ASSIGNMENT_GROUP_CODE: 'SD_L1',
        };
        return Promise.resolve(configs[key] ?? null);
      });
      mockPriority.calculatePriority.mockResolvedValue('P1');
      mockSla.calculateDueDates.mockResolvedValue({
        responseDue:   new Date(Date.now() + 15 * 60_000),
        resolutionDue: new Date(Date.now() + 240 * 60_000),
      });
      mockPrisma.assignmentGroup.findFirst.mockResolvedValue(buildGroup());
      mockPrisma.incident.count.mockResolvedValue(0);
      // $transaction chạy callback ngay
      mockPrisma.$transaction.mockImplementation((cb: (tx: typeof mockPrisma) => Promise<unknown>) =>
        cb(mockPrisma),
      );
      mockPrisma.incident.create.mockResolvedValue(buildIncident({ priorityCode: 'P1' }));
      mockPrisma.auditLog.create.mockResolvedValue({});
    });

    it('phai tinh dung priorityCode tu ma tran impact x urgency', async () => {
      // Act
      await service.create(dto, 'user-l1');

      // Assert
      expect(mockPriority.calculatePriority).toHaveBeenCalledWith('INCIDENT', 'HIGH', 'HIGH');
    });

    it('phai tinh SLA due dates sau khi co priority', async () => {
      // Act
      await service.create(dto, 'user-l1');

      // Assert
      expect(mockSla.calculateDueDates).toHaveBeenCalledWith(
        'INCIDENT',
        'P1',
        expect.any(Date),
      );
    });

    it('phai gan nhom mac dinh neu khong truyen assignedGroupId', async () => {
      // Act
      await service.create(dto, 'user-l1');

      // Assert
      const createArg = mockPrisma.incident.create.mock.calls[0][0].data;
      expect(createArg.assignedGroupId).toBe('group-sd-l1');
    });

    it('phai emit event sau khi tao thanh cong', async () => {
      // Act
      await service.create(dto, 'user-l1');

      // Assert
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'incident.created',
        expect.objectContaining({ actorId: 'user-l1' }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // assign — phân công nhóm / người xử lý
  // ══════════════════════════════════════════════════════════════════

  describe('assign', () => {
    it('phai throw NotFoundException khi incident khong ton tai', async () => {
      // Arrange — findOne dùng findFirst
      mockPrisma.incident.findFirst.mockResolvedValue(null);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));

      // Act & Assert
      await expect(
        service.assign('inc-999', { assignedGroupId: 'group-l2' }, 'user-manager'),
      ).rejects.toThrow(NotFoundException);
    });

    it('phai cap nhat assignedGroupId va assignedUserId khi hop le', async () => {
      // Arrange
      mockPrisma.incident.findFirst.mockResolvedValue(buildIncident({ status: 'IN_PROGRESS' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      // assign gọi findUnique để lấy group name cho audit log
      mockPrisma.assignmentGroup.findUnique.mockResolvedValue({ name: 'Nhóm L2' });
      mockPrisma.incident.update.mockResolvedValue(buildIncident({ assignedGroupId: 'group-l2' }));
      mockPrisma.auditLog.create.mockResolvedValue({});

      // Act
      await service.assign('inc-1', { assignedGroupId: 'group-l2' }, 'user-manager');

      // Assert
      const updateArg = mockPrisma.incident.update.mock.calls[0][0].data;
      expect(updateArg.assignedGroupId).toBe('group-l2');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // transition — chuyển trạng thái qua WorkflowService
  // ══════════════════════════════════════════════════════════════════

  describe('transition', () => {
    const dto = { toStatus: 'IN_PROGRESS' };

    it('phai throw BadRequestException khi workflow khong cho phep transition', async () => {
      // Arrange — user là assignedUser nên qua được assertUserCanAct
      const incident = buildIncident({ status: 'CLOSED', assignedUserId: 'user-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException('WF_001: Không thể chuyển'),
      );

      // Act & Assert
      await expect(service.transition('inc-1', dto, 'user-l1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('phai throw ForbiddenException khi user thieu quyen chuyen trang thai', async () => {
      // Arrange — user là assignedUser nên qua assertUserCanAct
      const incident = buildIncident({ assignedUserId: 'user-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new ForbiddenException('WF_002: Thiếu quyền'),
      );

      // Act & Assert
      await expect(service.transition('inc-1', dto, 'user-l1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('phai cap nhat status va emit event khi hop le', async () => {
      // Arrange — user là assignedUser
      const incident = buildIncident({ assignedUserId: 'user-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.assertCanTransition.mockResolvedValue({
        toStatus: 'IN_PROGRESS',
        notifyEventKey: 'INCIDENT_IN_PROGRESS',
      });
      mockPrisma.incident.update.mockResolvedValue({ ...incident, status: 'IN_PROGRESS' });
      mockPrisma.auditLog.create.mockResolvedValue({});

      // Act
      await service.transition('inc-1', dto, 'user-l1');

      // Assert
      const updateArg = mockPrisma.incident.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('IN_PROGRESS');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // resolve — giải quyết sự cố
  // ══════════════════════════════════════════════════════════════════

  describe('resolve', () => {
    const dto = { resolutionNote: 'Đã khắc phục lỗi mạng' };

    it('phai throw NotFoundException khi incident khong ton tai', async () => {
      // Arrange
      mockPrisma.incident.findFirst.mockResolvedValue(null);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));

      // Act & Assert
      await expect(service.resolve('inc-999', dto, 'user-l2')).rejects.toThrow(NotFoundException);
    });

    it('phai throw BadRequestException khi incident da o trang thai RESOLVED', async () => {
      // Arrange — user là assignedUser nên qua assertUserCanAct
      mockPrisma.incident.findFirst.mockResolvedValue(
        buildIncident({ status: 'RESOLVED', assignedUserId: 'user-l2' }),
      );
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException('Không thể chuyển RESOLVED → RESOLVED'),
      );

      // Act & Assert
      await expect(service.resolve('inc-1', dto, 'user-l2')).rejects.toThrow(BadRequestException);
    });

    it('phai ghi resolvedAt va emit incident.resolved khi hop le', async () => {
      // Arrange
      const incident = buildIncident({ status: 'IN_PROGRESS', assignedUserId: 'user-l2' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.assertCanTransition.mockResolvedValue({
        toStatus: 'RESOLVED',
        notifyEventKey: 'INCIDENT_RESOLVED',
      });
      mockPrisma.incident.update.mockResolvedValue({
        ...incident,
        status: 'RESOLVED',
        resolvedAt: new Date(),
      });
      mockPrisma.auditLog.create.mockResolvedValue({});

      // Act
      await service.resolve('inc-1', dto, 'user-l2');

      // Assert
      const updateArg = mockPrisma.incident.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('RESOLVED');
      expect(updateArg.resolvedAt).toBeInstanceOf(Date);
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'incident.resolved',
        expect.objectContaining({ actorId: 'user-l2' }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // addComment — thêm bình luận
  // ══════════════════════════════════════════════════════════════════

  describe('addComment', () => {
    it('phai throw NotFoundException khi incident khong ton tai', async () => {
      // Arrange
      mockPrisma.incident.findFirst.mockResolvedValue(null);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));

      // Act & Assert
      await expect(
        service.addComment('inc-999', { content: 'test' }, 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('phai throw ForbiddenException khi user khong co quyen comment', async () => {
      // Arrange
      mockPrisma.incident.findFirst.mockResolvedValue(buildIncident({ status: 'IN_PROGRESS' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]);
      mockPermissionService.can.mockResolvedValue(false);

      // Act & Assert
      await expect(
        service.addComment('inc-1', { content: 'test' }, 'user-viewer'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('phai tao comment khi co quyen', async () => {
      // Arrange
      const incident = buildIncident({ status: 'IN_PROGRESS' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([{ groupId: 'group-sd-l1' }]);
      mockPermissionService.can.mockResolvedValue(true);
      mockPrisma.incidentComment.create.mockResolvedValue({
        id: 'comment-1',
        content: 'Đang kiểm tra',
        isInternal: false,
      });

      // Act
      const result = await service.addComment(
        'inc-1',
        { content: 'Đang kiểm tra', isInternal: false },
        'user-l1',
      );

      // Assert — incidentComment.create dùng field userId (không phải authorId)
      expect(result.id).toBe('comment-1');
      expect(mockPrisma.incidentComment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            content: 'Đang kiểm tra',
            userId: 'user-l1',
          }),
        }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // transferGroup — chuyển nhóm xử lý
  // ══════════════════════════════════════════════════════════════════

  describe('transferGroup', () => {
    it('phai reset status ve NEW khi chuyen nhom thanh cong', async () => {
      // Arrange — user là assignedUser nên qua assertUserCanAct
      const incident = buildIncident({ status: 'IN_PROGRESS', assignedGroupId: 'group-l1', assignedUserId: 'user-l1' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      // transferGroup gọi findUnique 2 lần: lần 1 = oldGroup, lần 2 = newGroup
      mockPrisma.assignmentGroup.findUnique
        .mockResolvedValueOnce({ name: 'Nhóm L1' })   // oldGroup
        .mockResolvedValueOnce({ id: 'group-l2', name: 'Nhóm L2' }); // newGroup
      mockPrisma.incident.update.mockResolvedValue({ ...incident, status: 'NEW', assignedGroupId: 'group-l2', assignedUserId: null });
      mockPrisma.auditLog.create.mockResolvedValue({});

      // Act
      await service.transferGroup('inc-1', { groupId: 'group-l2', note: 'Cần chuyên gia L2' }, 'user-l1');

      // Assert
      const updateArg = mockPrisma.incident.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('NEW');
      expect(updateArg.assignedUserId).toBeNull();
    });

    it('phai throw NotFoundException khi nhom dich khong ton tai', async () => {
      // Arrange — user là assignedUser
      mockPrisma.incident.findFirst.mockResolvedValue(
        buildIncident({ status: 'IN_PROGRESS', assignedUserId: 'user-l1', assignedGroupId: null }),
      );
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      // transferGroup: oldGroup = null (no assignedGroupId), newGroup = null (not found)
      mockPrisma.assignmentGroup.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.transferGroup('inc-1', { groupId: 'group-not-exist', note: '...' }, 'user-l1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // getAvailableActionsForUser — lấy danh sách action khả dụng
  // ══════════════════════════════════════════════════════════════════

  describe('getAvailableActionsForUser', () => {
    it('phai tra ve action TAKE khi user la thanh vien nhom va incident la NEW', async () => {
      // Arrange
      const incident = buildIncident({ status: 'NEW', assignedUserId: null });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:read:all', 'incident:assign:all']),
      );
      mockWorkflow.getAvailableActions.mockResolvedValue([
        { toStatus: 'IN_PROGRESS', label: 'Tiếp nhận', requiredPermission: 'incident:assign:all' },
      ]);
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([
        { groupId: 'group-sd-l1' },
      ]);

      // Act
      const actions = await service.getAvailableActionsForUser('inc-1', 'user-l1');

      // Assert
      expect(actions.some((a) => a.label === 'Tiếp nhận' || a.toStatus === 'IN_PROGRESS')).toBe(true);
    });

    it('phai gop cac transition trung toStatus thanh mot nut (khong lap)', async () => {
      const incident = buildIncident({ status: 'PENDING', assignedUserId: 'user-agent' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.getAvailableActions.mockResolvedValue([
        { toStatus: 'IN_PROGRESS', label: 'Tiep tuc 1', requiredPermission: 'incident:assign:all' },
        { toStatus: 'IN_PROGRESS', label: 'Tiep tuc 2', requiredPermission: 'incident:assign:all' },
      ]);
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]);

      const actions = await service.getAvailableActionsForUser('inc-1', 'user-1');

      const toInProgress = actions.filter((a) => a.type === 'TRANSITION' && a.toStatus === 'IN_PROGRESS');
      expect(toInProgress).toHaveLength(1);
    });

    it('phai tra ve mang rong khi incident da CLOSED', async () => {
      // Arrange
      const incident = buildIncident({ status: 'CLOSED' });
      mockPrisma.incident.findFirst.mockResolvedValue(incident);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockWorkflow.getAvailableActions.mockResolvedValue([]);
      mockPrisma.assignmentGroupMember.findMany.mockResolvedValue([]);

      // Act
      const actions = await service.getAvailableActionsForUser('inc-1', 'user-l1');

      // Assert
      expect(actions).toHaveLength(0);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // deleteAttachment
  // ══════════════════════════════════════════════════════════════════

  describe('deleteAttachment', () => {
    const safePath = path.join(process.cwd(), 'uploads', 'incidents', 'inc-1', 'f.pdf');
    let unlinkSpy: jest.SpiedFunction<typeof fsPromises.unlink>;

    beforeEach(() => {
      unlinkSpy = jest.spyOn(fsPromises, 'unlink').mockResolvedValue(undefined);
    });

    afterEach(() => {
      unlinkSpy.mockRestore();
    });

    it('phai throw BadRequestException khi incident da RESOLVED', async () => {
      mockPrisma.incident.findFirst.mockResolvedValue({
        ...buildIncident({ status: 'RESOLVED' }),
        comments: [],
        attachments: [],
      });
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockPermissionService.can.mockResolvedValue(true);

      await expect(service.deleteAttachment('inc-1', 'att-1', 'user-l1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.incidentAttachment.findFirst).not.toHaveBeenCalled();
    });

    it('phai xoa ban ghi, audit va goi unlink khi hop le', async () => {
      mockPrisma.incident.findFirst.mockResolvedValue({
        ...buildIncident(),
        comments: [],
        attachments: [],
      });
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));
      mockPermissionService.can.mockResolvedValue(true);
      mockPrisma.incidentAttachment.findFirst.mockResolvedValue({
        id: 'att-1',
        incidentId: 'inc-1',
        fileName: 'f.pdf',
        filePath: safePath,
        fileSize: 1,
        mimeType: 'application/pdf',
        uploadedBy: 'user-l1',
        createdAt: new Date(),
      });
      mockPrisma.$transaction.mockImplementation((cb: (tx: typeof mockPrisma) => Promise<unknown>) =>
        cb(mockPrisma),
      );
      mockPrisma.incidentAttachment.delete.mockResolvedValue({});
      mockPrisma.auditLog.create.mockResolvedValue({});

      await service.deleteAttachment('inc-1', 'att-1', 'user-l1');

      expect(mockPrisma.incidentAttachment.delete).toHaveBeenCalledWith({ where: { id: 'att-1' } });
      expect(mockPrisma.auditLog.create).toHaveBeenCalled();
      expect(unlinkSpy).toHaveBeenCalledWith(path.resolve(safePath));
    });
  });
});
