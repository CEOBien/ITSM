/**
 * Unit tests cho ChangeService
 * Kiểm tra: đọc theo scope quyền, tạo CR, submit, bỏ phiếu CAB,
 * lên lịch, triển khai, hoàn thành.
 */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ChangeService } from './change.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { ApprovalService } from '../../domain/approval/approval.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';

// ─── Mock factories ────────────────────────────────────────────────────────────

const mockPrisma = {
  change: {
    findMany:  jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create:    jest.fn(),
    update:    jest.fn(),
    count:     jest.fn(),
  },
  changeApproval: {
    create: jest.fn(),
    update: jest.fn(),
  },
  changeComment: {
    create: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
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

const mockApproval = {
  getPolicy:       jest.fn(),
  evaluateVotes:   jest.fn(),
  invalidateCache: jest.fn(),
};

const mockSystemConfig = {
  get: jest.fn(),
};

const mockPermissionService = {
  getUserPermissions: jest.fn(),
  can: jest.fn(),
};

const mockEventEmitter = {
  emit: jest.fn(),
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const buildChange = (overrides: Record<string, unknown> = {}) => ({
  id: 'cr-1',
  crNo: 'CR-2026-0001',
  title: 'Nâng cấp Core Banking',
  description: 'Cập nhật phiên bản 4.1',
  typeCode: 'NORMAL',
  status: 'DRAFT',
  riskLevel: 'HIGH',
  rollbackPlan: 'Restore từ snapshot',
  implementationPlan: 'Theo phụ lục A',
  createdBy: 'user-l2',
  orgUnitId: 'org-it',
  scheduledAt: null as Date | null,
  submittedAt: null as Date | null,
  completedAt: null as Date | null,
  approvals: [] as { userId: string; vote: string | null; id: string; changeId: string; comment: string | null; votedAt: Date | null; createdAt: Date }[],
  comments:  [] as unknown[],
  creator: { id: 'user-l2', fullName: 'Lê Văn L2' },
  orgUnit: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const buildPolicy = (overrides: Record<string, unknown> = {}) => ({
  id: 'policy-1',
  entityType: 'CHANGE',
  changeTypeCode: 'NORMAL',
  approverPermission: 'change:approve:all',
  minApprovals: 3,
  minRejections: 2,
  autoApprove: false,
  timeoutHours: 72,
  timeoutAction: 'REJECT',
  isActive: true,
  ...overrides,
});

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('ChangeService', () => {
  let service: ChangeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChangeService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: WorkflowService,     useValue: mockWorkflow },
        { provide: ApprovalService,     useValue: mockApproval },
        { provide: SystemConfigService, useValue: mockSystemConfig },
        { provide: PermissionService,   useValue: mockPermissionService },
        { provide: EventEmitter2,       useValue: mockEventEmitter },
      ],
    }).compile();

    service = module.get<ChangeService>(ChangeService);

    // Mặc định $transaction chạy callback ngay
    mockPrisma.$transaction.mockImplementation(
      (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma),
    );
    mockPrisma.auditLog.create.mockResolvedValue({});
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ══════════════════════════════════════════════════════════════════
  // buildReadScopeWhere (thông qua findAll)
  // ══════════════════════════════════════════════════════════════════

  describe('buildReadScopeWhere (thông qua findAll)', () => {
    const setupFindAll = () => {
      mockPrisma.change.findMany.mockResolvedValue([]);
      mockPrisma.change.count.mockResolvedValue(0);
    };

    it('phai khong them scope filter khi user co change:read:all', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['change:read:all']),
      );
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-manager');

      // Assert — finalWhere không có AND[scopeWhere]
      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('AND');
    });

    it('phai loc theo createdBy khi chi co change:read:own', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['change:read:own']),
      );
      mockPrisma.user.findUnique.mockResolvedValue({ orgUnitId: null });
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-enduser');

      // Assert
      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg.AND[1].OR).toEqual(
        expect.arrayContaining([{ createdBy: 'user-enduser' }]),
      );
    });

    it('phai loc theo orgUnitId khi co change:read:group', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['change:read:group']),
      );
      mockPrisma.user.findUnique.mockResolvedValue({ orgUnitId: 'org-it' });
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-l1');

      // Assert
      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg.AND[1].OR).toEqual(
        expect.arrayContaining([{ orgUnitId: 'org-it' }]),
      );
    });

    it('phai chan truy cap khi user khong co quyen doc', async () => {
      // Arrange
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set());
      mockPrisma.user.findUnique.mockResolvedValue({ orgUnitId: null });
      setupFindAll();

      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'user-no-access');

      // Assert
      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg.AND[1].id).toBe('__NO_CHANGE_ACCESS__');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // findOne
  // ══════════════════════════════════════════════════════════════════

  describe('findOne', () => {
    it('phai throw NotFoundException khi CR khong ton tai', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(null);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));

      // Act & Assert
      await expect(service.findOne('cr-999', 'user-1')).rejects.toThrow(NotFoundException);
    });

    it('phai tra ve change khi ton tai va user co quyen doc', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(buildChange());
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));

      // Act
      const result = await service.findOne('cr-1', 'user-manager');

      // Assert
      expect(result.id).toBe('cr-1');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // create — tạo Change Request mới
  // ══════════════════════════════════════════════════════════════════

  describe('create', () => {
    const dto = {
      title: 'Nâng cấp DB',
      description: 'Migrate dữ liệu',
      typeCode: 'NORMAL',
      riskLevel: 'MEDIUM',
      rollbackPlan: 'Restore snapshot',
      implementationPlan: 'Theo kế hoạch phụ lục A',
    };

    beforeEach(() => {
      mockSystemConfig.get.mockImplementation((key: string) =>
        Promise.resolve(key === 'TICKET_PREFIX_CHANGE' ? 'CR' : null),
      );
      mockPrisma.change.count.mockResolvedValue(5);
      mockPrisma.change.create.mockResolvedValue(buildChange());
    });

    it('phai tao CR voi status DRAFT', async () => {
      // Act
      await service.create(dto, 'user-l2');

      // Assert
      const createArg = mockPrisma.change.create.mock.calls[0][0].data;
      expect(createArg.status).toBe('DRAFT');
      expect(createArg.createdBy).toBe('user-l2');
    });

    it('phai sinh crNo theo format CR-YYYY-NNNN', async () => {
      // Act
      await service.create(dto, 'user-l2');

      // Assert
      const createArg = mockPrisma.change.create.mock.calls[0][0].data;
      expect(createArg.crNo).toMatch(/^CR-\d{4}-\d{4}$/);
    });

    it('phai ghi audit log sau khi tao', async () => {
      // Act
      await service.create(dto, 'user-l2');

      // Assert
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            entityType: 'CHANGE',
            action: 'CREATED',
            actorId: 'user-l2',
          }),
        }),
      );
    });

    it('phai emit change.created event', async () => {
      // Act
      await service.create(dto, 'user-l2');

      // Assert
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.created',
        expect.objectContaining({ actorId: 'user-l2' }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // update — sửa CR
  // ══════════════════════════════════════════════════════════════════

  describe('update', () => {
    it('phai throw BadRequestException khi CR khong o trang thai DRAFT', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(buildChange({ status: 'SUBMITTED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));

      // Act & Assert
      await expect(
        service.update('cr-1', { title: 'Tiêu đề mới' }, 'user-l2'),
      ).rejects.toThrow(BadRequestException);
    });

    it('phai cap nhat CR khi dang DRAFT', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(buildChange({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockPrisma.change.update.mockResolvedValue(buildChange({ title: 'Tiêu đề mới' }));

      // Act
      const result = await service.update('cr-1', { title: 'Tiêu đề mới' }, 'user-l2');

      // Assert
      expect(mockPrisma.change.update).toHaveBeenCalled();
      expect(result.title).toBe('Tiêu đề mới');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // submit — nộp CR để xét duyệt
  // ══════════════════════════════════════════════════════════════════

  describe('submit', () => {
    it('phai chuyen trang thai STANDARD len SCHEDULED (auto-approve)', async () => {
      // Arrange
      const change = buildChange({ typeCode: 'STANDARD' });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SUBMITTED' });
      mockApproval.getPolicy.mockResolvedValue(buildPolicy({ autoApprove: true }));
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'SCHEDULED' });

      // Act
      const result = await service.submit('cr-1', 'user-l2');

      // Assert
      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('SCHEDULED');
      expect(result.status).toBe('SCHEDULED');
    });

    it('phai chuyen trang thai NORMAL len SUBMITTED va doi CAB bieu quyet', async () => {
      // Arrange
      const change = buildChange({ typeCode: 'NORMAL' });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SUBMITTED' });
      mockApproval.getPolicy.mockResolvedValue(buildPolicy({ autoApprove: false }));
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'SUBMITTED' });

      // Act
      const result = await service.submit('cr-1', 'user-l2');

      // Assert
      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('SUBMITTED');
      expect(result.status).toBe('SUBMITTED');
    });

    it('phai throw khi workflow khong cho phep transition', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(buildChange({ status: 'APPROVED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException('WF_001'),
      );

      // Act & Assert
      await expect(service.submit('cr-1', 'user-l2')).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // vote — CAB bỏ phiếu
  // ══════════════════════════════════════════════════════════════════

  describe('vote', () => {
    it('phai throw BadRequestException khi CR khong o trang thai SUBMITTED', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(buildChange({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));

      // Act & Assert
      await expect(
        service.vote('cr-1', { vote: 'APPROVE', comment: '' }, 'cab-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('phai throw ConflictException khi CAB member da bieu quyet roi', async () => {
      // Arrange
      const change = buildChange({
        status: 'SUBMITTED',
        approvals: [{ userId: 'cab-1', vote: 'APPROVE', id: 'appr-1', changeId: 'cr-1', comment: null, votedAt: new Date(), createdAt: new Date() }],
      });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockApproval.getPolicy.mockResolvedValue(buildPolicy());

      // Act & Assert
      await expect(
        service.vote('cr-1', { vote: 'REJECT', comment: '' }, 'cab-1'),
      ).rejects.toThrow(ConflictException);
    });

    it('phai tao ChangeApproval va goi evaluateVotes khi bieu quyet hop le', async () => {
      // Arrange
      const change = buildChange({ status: 'SUBMITTED', approvals: [] });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockApproval.getPolicy.mockResolvedValue(buildPolicy());
      mockApproval.evaluateVotes.mockResolvedValue('PENDING');
      mockPrisma.changeApproval.create.mockResolvedValue({});
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'SUBMITTED' });

      // Act
      await service.vote('cr-1', { vote: 'APPROVE', comment: 'OK' }, 'cab-2');

      // Assert
      expect(mockPrisma.changeApproval.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            changeId: 'cr-1',
            userId: 'cab-2',
            vote: 'APPROVE',
          }),
        }),
      );
      expect(mockApproval.evaluateVotes).toHaveBeenCalledWith('cr-1');
    });

    it('phai cap nhat status CR len APPROVED khi du phieu bieu quyet', async () => {
      // Arrange
      const change = buildChange({ status: 'SUBMITTED', approvals: [] });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockApproval.getPolicy.mockResolvedValue(buildPolicy());
      mockApproval.evaluateVotes.mockResolvedValue('APPROVED');
      mockPrisma.changeApproval.create.mockResolvedValue({});
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'APPROVED' });

      // Act
      await service.vote('cr-1', { vote: 'APPROVE', comment: '' }, 'cab-3');

      // Assert
      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('APPROVED');
    });

    it('phai cap nhat status CR len REJECTED khi du phieu tu choi', async () => {
      // Arrange
      const change = buildChange({ status: 'SUBMITTED', approvals: [] });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockApproval.getPolicy.mockResolvedValue(buildPolicy());
      mockApproval.evaluateVotes.mockResolvedValue('REJECTED');
      mockPrisma.changeApproval.create.mockResolvedValue({});
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'REJECTED' });

      // Act
      await service.vote('cr-1', { vote: 'REJECT', comment: 'Rủi ro cao' }, 'cab-1');

      // Assert
      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('REJECTED');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // schedule — lên lịch triển khai
  // ══════════════════════════════════════════════════════════════════

  describe('schedule', () => {
    it('phai throw khi CR chua duoc APPROVED', async () => {
      // Arrange
      mockPrisma.change.findFirst.mockResolvedValue(buildChange({ status: 'SUBMITTED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException('WF_001'),
      );

      // Act & Assert
      await expect(
        service.schedule('cr-1', { scheduledAt: new Date().toISOString() }, 'user-manager'),
      ).rejects.toThrow(BadRequestException);
    });

    it('phai cap nhat scheduledAt va status SCHEDULED khi hop le', async () => {
      // Arrange
      const change = buildChange({ status: 'APPROVED' });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      const scheduledAt = new Date('2026-06-01T03:00:00.000Z');
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SCHEDULED' });
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'SCHEDULED', scheduledAt });

      // Act
      await service.schedule('cr-1', { scheduledAt: scheduledAt.toISOString() }, 'user-manager');

      // Assert
      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('SCHEDULED');
      expect(updateArg.scheduledAt).toBeInstanceOf(Date);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // implement — bắt đầu triển khai
  // ══════════════════════════════════════════════════════════════════

  describe('implement', () => {
    it('phai chuyen sang IMPLEMENTING khi hop le', async () => {
      // Arrange
      const change = buildChange({ status: 'SCHEDULED' });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'IMPLEMENTING' });
      mockPrisma.change.update.mockResolvedValue({ ...change, status: 'IMPLEMENTING' });

      // Act
      const result = await service.implement('cr-1', 'user-l2');

      // Assert
      expect(result.status).toBe('IMPLEMENTING');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.implementing',
        expect.objectContaining({ actorId: 'user-l2' }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // complete — hoàn thành triển khai
  // ══════════════════════════════════════════════════════════════════

  describe('complete', () => {
    it('phai ghi completedAt va chuyen sang DONE', async () => {
      // Arrange
      const change = buildChange({ status: 'IMPLEMENTING' });
      mockPrisma.change.findFirst.mockResolvedValue(change);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['change:read:all']));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'DONE' });
      mockPrisma.change.update.mockResolvedValue({
        ...change,
        status: 'DONE',
        completedAt: new Date(),
      });

      // Act
      const result = await service.complete('cr-1', { note: 'Triển khai thành công' }, 'user-l2');

      // Assert
      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('DONE');
      expect(updateArg.completedAt).toBeInstanceOf(Date);
      expect(result.status).toBe('DONE');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.completed',
        expect.objectContaining({ actorId: 'user-l2' }),
      );
    });
  });
});
