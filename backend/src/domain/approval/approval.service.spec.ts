import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ApprovalService, ApprovalResult } from './approval.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';

const mockPrisma = {
  approvalConfig: {
    findFirst: jest.fn(),
  },
  change: {
    findUnique: jest.fn(),
  },
};

const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
};

describe('ApprovalService', () => {
  let service: ApprovalService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApprovalService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
      ],
    }).compile();

    service = module.get<ApprovalService>(ApprovalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const buildPolicy = (overrides: Record<string, unknown> = {}) => ({
    id: 'policy-1',
    entityType: 'CHANGE',
    changeTypeCode: 'NORMAL',
    approverPermission: 'change:approve:all',
    minApprovals: 3,
    minRejections: 2,
    autoApprove: false,
    timeoutHours: null,
    timeoutAction: null,
    isActive: true,
    ...overrides,
  });

  const buildChange = (
    approvals: { vote: string | null }[],
    overrides: Record<string, unknown> = {},
  ) => ({
    id: 'change-1',
    typeCode: 'NORMAL',
    submittedAt: new Date(Date.now() - 2 * 3_600_000), // 2 gio truoc
    approvals: approvals.map((a, i) => ({
      id: `approval-${i}`,
      changeId: 'change-1',
      userId: `user-${i}`,
      vote: a.vote,
      comment: null,
      votedAt: new Date(),
      createdAt: new Date(),
    })),
    ...overrides,
  });

  // ─── getPolicy ────────────────────────────────────────────────

  describe('getPolicy', () => {
    it('phai tra ve config tu cache khi co cache', async () => {
      // Arrange
      const policy = buildPolicy();
      mockCache.get.mockResolvedValue(policy);

      // Act
      const result = await service.getPolicy('CHANGE', 'NORMAL');

      // Assert
      expect(result).toBe(policy);
      expect(mockPrisma.approvalConfig.findFirst).not.toHaveBeenCalled();
    });

    it('phai doc tu DB va luu cache khi cache miss', async () => {
      // Arrange
      const policy = buildPolicy();
      mockCache.get.mockResolvedValue(null);
      mockPrisma.approvalConfig.findFirst.mockResolvedValue(policy);

      // Act
      const result = await service.getPolicy('CHANGE', 'NORMAL');

      // Assert
      expect(result).toEqual(policy);
      expect(mockCache.set).toHaveBeenCalledWith(
        'approval_config:CHANGE:NORMAL',
        policy,
        600,
      );
    });

    it('phai throw NotFoundException khi khong co config cho loai change do', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.approvalConfig.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getPolicy('CHANGE', 'UNKNOWN_TYPE')).rejects.toThrow(NotFoundException);
    });
  });

  // ─── evaluateVotes ────────────────────────────────────────────

  describe('evaluateVotes', () => {
    it('phai tra ve APPROVED ngay khi autoApprove = true (STANDARD change)', async () => {
      // Arrange
      mockPrisma.change.findUnique.mockResolvedValue(buildChange([]));
      mockCache.get.mockResolvedValue(buildPolicy({ autoApprove: true }));

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert
      expect(result).toBe<ApprovalResult>('APPROVED');
    });

    it('phai tra ve APPROVED khi so phieu dong y dat nguong minApprovals', async () => {
      // Arrange
      mockPrisma.change.findUnique.mockResolvedValue(
        buildChange([{ vote: 'APPROVE' }, { vote: 'APPROVE' }, { vote: 'APPROVE' }]),
      );
      mockCache.get.mockResolvedValue(buildPolicy({ minApprovals: 3 }));

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert
      expect(result).toBe<ApprovalResult>('APPROVED');
    });

    it('phai tra ve REJECTED khi so phieu tu choi dat nguong minRejections', async () => {
      // Arrange
      mockPrisma.change.findUnique.mockResolvedValue(
        buildChange([{ vote: 'REJECT' }, { vote: 'REJECT' }]),
      );
      mockCache.get.mockResolvedValue(buildPolicy({ minRejections: 2 }));

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert
      expect(result).toBe<ApprovalResult>('REJECTED');
    });

    it('phai tra ve PENDING khi chua du so phieu va chua het han', async () => {
      // Arrange
      mockPrisma.change.findUnique.mockResolvedValue(
        buildChange([{ vote: 'APPROVE' }]), // chi 1/3 phieu
      );
      mockCache.get.mockResolvedValue(buildPolicy({ minApprovals: 3, timeoutHours: 48 }));

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert
      expect(result).toBe<ApprovalResult>('PENDING');
    });

    it('phai tra ve REJECT khi het timeout va timeoutAction = REJECT', async () => {
      // Arrange — submittedAt 25 gio truoc, timeout 24 gio
      const submittedAt = new Date(Date.now() - 25 * 3_600_000);
      mockPrisma.change.findUnique.mockResolvedValue(
        buildChange([{ vote: 'APPROVE' }], { submittedAt }),
      );
      mockCache.get.mockResolvedValue(
        buildPolicy({ timeoutHours: 24, timeoutAction: 'REJECT' }),
      );

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert
      expect(result).toBe('REJECT');
    });

    it('phai tra ve APPROVE khi het timeout va timeoutAction = APPROVE', async () => {
      // Arrange
      const submittedAt = new Date(Date.now() - 25 * 3_600_000);
      mockPrisma.change.findUnique.mockResolvedValue(
        buildChange([], { submittedAt }),
      );
      mockCache.get.mockResolvedValue(
        buildPolicy({ timeoutHours: 24, timeoutAction: 'APPROVE' }),
      );

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert
      expect(result).toBe('APPROVE');
    });

    it('phai throw NotFoundException khi change khong ton tai', async () => {
      // Arrange
      mockPrisma.change.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.evaluateVotes('not-exist')).rejects.toThrow(NotFoundException);
    });

    it('phai bo qua timeout khi submittedAt la null', async () => {
      // Arrange — change chua duoc submit (submittedAt = null)
      mockPrisma.change.findUnique.mockResolvedValue(
        buildChange([{ vote: 'APPROVE' }], { submittedAt: null }),
      );
      mockCache.get.mockResolvedValue(
        buildPolicy({ minApprovals: 3, timeoutHours: 24, timeoutAction: 'REJECT' }),
      );

      // Act
      const result = await service.evaluateVotes('change-1');

      // Assert — phai la PENDING, khong bi timeout
      expect(result).toBe<ApprovalResult>('PENDING');
    });
  });

  // ─── invalidateCache ──────────────────────────────────────────

  describe('invalidateCache', () => {
    it('phai xoa dung cache key', async () => {
      // Act
      await service.invalidateCache('CHANGE', 'NORMAL');

      // Assert
      expect(mockCache.del).toHaveBeenCalledWith('approval_config:CHANGE:NORMAL');
    });
  });
});
