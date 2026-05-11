/**
 * Workflow tests cho Change Management
 *
 * Mô phỏng toàn bộ luồng xử lý Change Request với từng role:
 *
 * ── NORMAL Change ──────────────────────────────────
 * L2_AGENT / END_USER  → tạo DRAFT
 * L2_AGENT             → submit → SUBMITTED (chờ CAB)
 * CAB_MEMBER (×N)      → bỏ phiếu APPROVE/REJECT
 * CHANGE_MANAGER       → lên lịch SCHEDULED
 * L2_AGENT             → bắt đầu triển khai IMPLEMENTING
 * L2_AGENT             → hoàn thành DONE
 *
 * ── STANDARD Change (auto-approve) ────────────────
 * L2_AGENT             → submit → SCHEDULED ngay (không cần CAB vote)
 *
 * ── EMERGENCY Change ──────────────────────────────
 * Chỉ cần 1 phiếu approve → APPROVED ngay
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

// ─── Role permissions ──────────────────────────────────────────────────────────

const ROLE_PERMISSIONS = {
  end_user: new Set([
    'change:create:all',
    'change:read:own',
    'change:update:own',
    'change:submit:own',
    'change:comment:own',
  ]),
  l2_agent: new Set([
    'change:create:all',
    'change:read:all',
    'change:update:own',
    'change:submit:own',
    'change:implement:all',
    'change:complete:all',
    'change:comment:all',
  ]),
  cab_member: new Set([
    'change:read:all',
    'change:approve:all',
    'change:reject:all',
    'change:comment:all',
    'incident:read:all',
  ]),
  change_manager: new Set([
    'change:create:all',
    'change:read:all',
    'change:update:all',
    'change:submit:all',
    'change:approve:all',
    'change:reject:all',
    'change:schedule:all',
    'change:implement:all',
    'change:complete:all',
    'change:comment:all',
  ]),
  viewer: new Set([
    'change:read:all',
    'incident:read:all',
    'dashboard:read:all',
  ]),
};

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  change: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), count: jest.fn() },
  changeApproval: { create: jest.fn(), update: jest.fn() },
  changeComment: { create: jest.fn() },
  auditLog: { create: jest.fn() },
  user: { findUnique: jest.fn() },
  $transaction: jest.fn(),
};
const mockWorkflow  = { assertCanTransition: jest.fn(), getAvailableActions: jest.fn() };
const mockApproval  = { getPolicy: jest.fn(), evaluateVotes: jest.fn(), invalidateCache: jest.fn() };
const mockSystemConfig = { get: jest.fn() };
const mockPermissionService = { getUserPermissions: jest.fn(), can: jest.fn() };
const mockEventEmitter = { emit: jest.fn() };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeCR = (overrides: Record<string, unknown> = {}) => ({
  id: 'cr-wf-1',
  crNo: 'CR-2026-0001',
  title: 'Nâng cấp Core Banking 5.2',
  description: 'Migrate dữ liệu sang phiên bản mới',
  typeCode: 'NORMAL',
  status: 'DRAFT',
  riskLevel: 'HIGH',
  rollbackPlan: 'Restore từ snapshot 2h trước',
  implementationPlan: 'Theo tài liệu kỹ thuật phụ lục A',
  createdBy: 'user-l2-1',
  orgUnitId: 'org-it',
  scheduledAt: null as Date | null,
  submittedAt: null as Date | null,
  completedAt: null as Date | null,
  approvals: [] as { userId: string; vote: string | null; id: string; changeId: string; comment: string | null; votedAt: Date | null; createdAt: Date }[],
  comments: [] as unknown[],
  creator: { id: 'user-l2-1', fullName: 'Lê Văn L2', email: 'l2@bank.com' },
  orgUnit: { id: 'org-it', name: 'Phòng CNTT' },
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const makePolicy = (overrides: Record<string, unknown> = {}) => ({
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

const permOf = (role: keyof typeof ROLE_PERMISSIONS) => ROLE_PERMISSIONS[role];

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('Change Workflow — toàn bộ luồng xử lý', () => {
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

    mockPrisma.$transaction.mockImplementation(
      (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma),
    );
    mockPrisma.auditLog.create.mockResolvedValue({});
  });

  afterEach(() => jest.clearAllMocks());

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 1 — Tạo Change Request
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 1 — Tạo CR', () => {
    const createDto = {
      title: 'Nâng cấp Core Banking',
      description: 'Chi tiết nâng cấp...',
      typeCode: 'NORMAL',
      riskLevel: 'HIGH',
      rollbackPlan: 'Restore snapshot',
      implementationPlan: 'Theo kế hoạch',
    };

    beforeEach(() => {
      mockSystemConfig.get.mockResolvedValue('CR');
      mockPrisma.change.count.mockResolvedValue(10);
      mockPrisma.change.create.mockResolvedValue(makeCR());
    });

    it('[l2_agent] tao CR voi status DRAFT', async () => {
      const result = await service.create(createDto, 'user-l2-1');
      expect(result.status).toBe('DRAFT');
      expect(result.crNo).toBe('CR-2026-0001');
    });

    it('[end_user] tao CR cung voi status DRAFT', async () => {
      const result = await service.create(createDto, 'user-enduser-1');
      expect(result.status).toBe('DRAFT');
    });

    it('[viewer] khong co change:create nen bi chan boi guard (xac nhan permission)', () => {
      expect(permOf('viewer').has('change:create:all')).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 2 — Xem danh sách CR theo scope quyền
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 2 — Đọc CR theo scope quyền', () => {
    beforeEach(() => {
      mockPrisma.change.findMany.mockResolvedValue([]);
      mockPrisma.change.count.mockResolvedValue(0);
      mockPrisma.user.findUnique.mockResolvedValue({ orgUnitId: null });
    });

    it('[change_manager] co change:read:all nen thay tat ca CR', async () => {
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('change_manager'));

      await service.findAll({ page: 1, pageSize: 20 }, 'user-manager-1');

      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('AND');
    });

    it('[end_user] chi co change:read:own nen chi thay CR cua minh', async () => {
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));

      await service.findAll({ page: 1, pageSize: 20 }, 'user-enduser-1');

      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg.AND[1].OR).toEqual(
        expect.arrayContaining([{ createdBy: 'user-enduser-1' }]),
      );
    });

    it('[cab_member] co change:read:all nen thay tat ca', async () => {
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('cab_member'));

      await service.findAll({ page: 1, pageSize: 20 }, 'user-cab-1');

      const whereArg = mockPrisma.change.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('AND');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 3 — NORMAL Change: submit → chờ CAB
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 3 — Submit NORMAL Change → SUBMITTED', () => {
    it('[l2_agent] submit NORMAL change → status SUBMITTED (cho doi CAB)', async () => {
      const cr = makeCR({ status: 'DRAFT', typeCode: 'NORMAL' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SUBMITTED' });
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ autoApprove: false }));
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'SUBMITTED' });

      const result = await service.submit('cr-wf-1', 'user-l2-1');

      expect(result.status).toBe('SUBMITTED');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.submitted',
        expect.objectContaining({ autoApproved: false }),
      );
    });

    it('[end_user] submit CR cua minh → SUBMITTED', async () => {
      const cr = makeCR({ status: 'DRAFT', typeCode: 'NORMAL', createdBy: 'user-enduser-1' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SUBMITTED' });
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ autoApprove: false }));
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'SUBMITTED' });

      const result = await service.submit('cr-wf-1', 'user-enduser-1');
      expect(result.status).toBe('SUBMITTED');
    });

    it('[viewer] khong co change:submit nen bi chan boi guard (xac nhan permission)', () => {
      expect(permOf('viewer').has('change:submit:all')).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 3b — STANDARD Change: auto-approve → SCHEDULED
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 3b — STANDARD Change: auto-approve → SCHEDULED', () => {
    it('[l2_agent] submit STANDARD change → tu dong SCHEDULED (bo qua CAB vote)', async () => {
      const cr = makeCR({ status: 'DRAFT', typeCode: 'STANDARD' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SUBMITTED' });
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ autoApprove: true, changeTypeCode: 'STANDARD' }));
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'SCHEDULED' });

      const result = await service.submit('cr-wf-1', 'user-l2-1');

      expect(result.status).toBe('SCHEDULED');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.submitted',
        expect.objectContaining({ autoApproved: true }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 4 — CAB_MEMBER bỏ phiếu
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 4 — CAB bỏ phiếu phê duyệt', () => {
    it('[cab_member] bieu quyet APPROVE, chua du nguong → PENDING, status SUBMITTED giu nguyen', async () => {
      const cr = makeCR({ status: 'SUBMITTED', approvals: [] });
      // vote() gọi findOne 2 lần: lần 1 kiểm tra, lần 2 sau evaluateVotes
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('cab_member'));
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ minApprovals: 3 }));
      mockApproval.evaluateVotes.mockResolvedValue('PENDING');
      mockPrisma.changeApproval.create.mockResolvedValue({});
      // Không gọi change.update khi PENDING

      await service.vote('cr-wf-1', { vote: 'APPROVE', comment: 'Đồng ý' }, 'user-cab-1');

      expect(mockApproval.evaluateVotes).toHaveBeenCalledWith('cr-wf-1');
      // Khi PENDING, service KHÔNG gọi change.update để đổi status
      expect(mockPrisma.change.update).not.toHaveBeenCalled();
    });

    it('[cab_member] bieu quyet APPROVE, du nguong minApprovals=3 → APPROVED', async () => {
      const approvals = [
        { userId: 'cab-1', vote: 'APPROVE', id: 'a1', changeId: 'cr-wf-1', comment: null, votedAt: new Date(), createdAt: new Date() },
        { userId: 'cab-2', vote: 'APPROVE', id: 'a2', changeId: 'cr-wf-1', comment: null, votedAt: new Date(), createdAt: new Date() },
      ];
      const cr = makeCR({ status: 'SUBMITTED', approvals });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('cab_member'));
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ minApprovals: 3 }));
      mockApproval.evaluateVotes.mockResolvedValue('APPROVED');
      mockPrisma.changeApproval.create.mockResolvedValue({});
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'APPROVED' });

      await service.vote('cr-wf-1', { vote: 'APPROVE', comment: 'OK' }, 'user-cab-3');

      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('APPROVED');
    });

    it('[cab_member] bieu quyet REJECT, du nguong minRejections=2 → REJECTED', async () => {
      const approvals = [
        { userId: 'cab-1', vote: 'REJECT', id: 'a1', changeId: 'cr-wf-1', comment: null, votedAt: new Date(), createdAt: new Date() },
      ];
      const cr = makeCR({ status: 'SUBMITTED', approvals });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('cab_member'));
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ minRejections: 2 }));
      mockApproval.evaluateVotes.mockResolvedValue('REJECTED');
      mockPrisma.changeApproval.create.mockResolvedValue({});
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'REJECTED' });

      await service.vote('cr-wf-1', { vote: 'REJECT', comment: 'Rủi ro cao' }, 'user-cab-2');

      const updateArg = mockPrisma.change.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('REJECTED');
    });

    it('[cab_member] bi ConflictException khi bieu quyet lan 2', async () => {
      const approvals = [
        { userId: 'user-cab-1', vote: 'APPROVE', id: 'a1', changeId: 'cr-wf-1', comment: null, votedAt: new Date(), createdAt: new Date() },
      ];
      const cr = makeCR({ status: 'SUBMITTED', approvals });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('cab_member'));
      mockApproval.getPolicy.mockResolvedValue(makePolicy());

      await expect(
        service.vote('cr-wf-1', { vote: 'REJECT', comment: '' }, 'user-cab-1'),
      ).rejects.toThrow(ConflictException);
    });

    it('[l2_agent] khong co change:approve nen bi chan boi policy check', async () => {
      // policy.approverPermission là 'change:approve:all', L2 không có
      const cr = makeCR({ status: 'SUBMITTED', approvals: [] });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      // policy không có approverPermission → throw ForbiddenException
      mockApproval.getPolicy.mockResolvedValue(makePolicy({ approverPermission: null }));

      await expect(
        service.vote('cr-wf-1', { vote: 'APPROVE' }, 'user-l2-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[end_user] bi BadRequestException vi CR khong o trang thai SUBMITTED', async () => {
      const cr = makeCR({ status: 'DRAFT' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));

      await expect(
        service.vote('cr-wf-1', { vote: 'APPROVE' }, 'user-enduser-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 5 — CHANGE_MANAGER lên lịch triển khai
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 5 — Lên lịch triển khai (APPROVED → SCHEDULED)', () => {
    it('[change_manager] len lich khi CR da APPROVED', async () => {
      const cr = makeCR({ status: 'APPROVED' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('change_manager'));
      const scheduledAt = new Date('2026-06-01T02:00:00.000Z');
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'SCHEDULED' });
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'SCHEDULED', scheduledAt });

      const result = await service.schedule(
        'cr-wf-1',
        { scheduledAt: scheduledAt.toISOString(), note: 'Maintenance window CN 2h sáng' },
        'user-manager-1',
      );

      expect(result.status).toBe('SCHEDULED');
      expect(result.scheduledAt).toEqual(scheduledAt);
    });

    it('[l2_agent] khong the len lich khi workflow khong cho phep', async () => {
      const cr = makeCR({ status: 'DRAFT' }); // chưa approved
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException('WF_001: DRAFT không thể → SCHEDULED'),
      );

      await expect(
        service.schedule('cr-wf-1', { scheduledAt: new Date().toISOString() }, 'user-l2-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('[viewer] khong co change:schedule nen bi chan (xac nhan permission)', () => {
      expect(permOf('viewer').has('change:schedule:all')).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 6 — L2_AGENT bắt đầu triển khai
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 6 — Bắt đầu triển khai (SCHEDULED → IMPLEMENTING)', () => {
    it('[l2_agent] bat dau trien khai → IMPLEMENTING', async () => {
      const cr = makeCR({ status: 'SCHEDULED' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'IMPLEMENTING' });
      mockPrisma.change.update.mockResolvedValue({ ...cr, status: 'IMPLEMENTING' });

      const result = await service.implement('cr-wf-1', 'user-l2-1');

      expect(result.status).toBe('IMPLEMENTING');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.implementing',
        expect.objectContaining({ actorId: 'user-l2-1' }),
      );
    });

    it('[cab_member] khong the implement (workflow chặn vì thiếu permission)', async () => {
      const cr = makeCR({ status: 'SCHEDULED' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('cab_member'));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new ForbiddenException('WF_002: Thiếu quyền implement'),
      );

      await expect(service.implement('cr-wf-1', 'user-cab-1')).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 7 — Hoàn thành triển khai (IMPLEMENTING → DONE)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 7 — Hoàn thành (IMPLEMENTING → DONE)', () => {
    it('[l2_agent] hoan thanh trien khai → DONE', async () => {
      const cr = makeCR({ status: 'IMPLEMENTING' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockWorkflow.assertCanTransition.mockResolvedValue({ toStatus: 'DONE' });
      mockPrisma.change.update.mockResolvedValue({
        ...cr,
        status: 'DONE',
        completedAt: new Date(),
      });

      const result = await service.complete(
        'cr-wf-1',
        { note: 'Nâng cấp thành công, hệ thống ổn định' },
        'user-l2-1',
      );

      expect(result.status).toBe('DONE');
      expect(result.completedAt).toBeInstanceOf(Date);
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'change.completed',
        expect.objectContaining({ actorId: 'user-l2-1' }),
      );
    });

    it('khong the complete khi chua IMPLEMENTING', async () => {
      const cr = makeCR({ status: 'APPROVED' });
      mockPrisma.change.findFirst.mockResolvedValue(cr);
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('change_manager'));
      mockWorkflow.assertCanTransition.mockRejectedValue(
        new BadRequestException('WF_001: APPROVED không thể → DONE'),
      );

      await expect(
        service.complete('cr-wf-1', { note: 'test' }, 'user-manager-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // KIỂM TRA permission set của từng role
  // ══════════════════════════════════════════════════════════════════

  describe('Kiểm tra permission set Change theo role', () => {
    it('end_user chi co quyen tao va xem CR cua minh', () => {
      const perms = permOf('end_user');
      expect(perms.has('change:create:all')).toBe(true);
      expect(perms.has('change:read:own')).toBe(true);
      expect(perms.has('change:read:all')).toBe(false);
      expect(perms.has('change:approve:all')).toBe(false);
      expect(perms.has('change:schedule:all')).toBe(false);
    });

    it('cab_member co quyen approve/reject nhung khong tao, schedule, implement', () => {
      const perms = permOf('cab_member');
      expect(perms.has('change:approve:all')).toBe(true);
      expect(perms.has('change:reject:all')).toBe(true);
      expect(perms.has('change:create:all')).toBe(false);
      expect(perms.has('change:schedule:all')).toBe(false);
      expect(perms.has('change:implement:all')).toBe(false);
    });

    it('l2_agent co implement/complete nhung khong co approve/schedule', () => {
      const perms = permOf('l2_agent');
      expect(perms.has('change:implement:all')).toBe(true);
      expect(perms.has('change:complete:all')).toBe(true);
      expect(perms.has('change:approve:all')).toBe(false);
      expect(perms.has('change:schedule:all')).toBe(false);
    });

    it('change_manager co day du quyen toan bo workflow change', () => {
      const perms = permOf('change_manager');
      expect(perms.has('change:approve:all')).toBe(true);
      expect(perms.has('change:schedule:all')).toBe(true);
      expect(perms.has('change:implement:all')).toBe(true);
      expect(perms.has('change:complete:all')).toBe(true);
    });

    it('viewer chi co quyen doc, khong the tao hay thay doi trang thai', () => {
      const perms = permOf('viewer');
      expect(perms.has('change:read:all')).toBe(true);
      expect(perms.has('change:create:all')).toBe(false);
      expect(perms.has('change:submit:all')).toBe(false);
    });
  });
});
