import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import { PermissionService } from '../permission/permission.service';

const mockPrisma = {
  workflowConfig: {
    findMany: jest.fn(),
  },
};

const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
};

const mockPermissionService = {
  hasPermission: jest.fn(),
  getUserPermissions: jest.fn(),
};

describe('WorkflowService', () => {
  let service: WorkflowService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkflowService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
        { provide: PermissionService, useValue: mockPermissionService },
      ],
    }).compile();

    service = module.get<WorkflowService>(WorkflowService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const buildTransition = (overrides: Record<string, unknown> = {}) => ({
    id: 'wf-1',
    entityType: 'INCIDENT',
    fromStatus: 'NEW',
    toStatus: 'IN_PROGRESS',
    requiredPermission: 'incident:update:all',
    conditionFn: null,
    notifyEventKey: null,
    label: 'Tiep nhan',
    isActive: true,
    ...overrides,
  });

  // ─── getAllowedTransitions ────────────────────────────────────

  describe('getAllowedTransitions', () => {
    it('phai tra ve du lieu tu cache khi co cache', async () => {
      // Arrange
      const cached = [buildTransition()];
      mockCache.get.mockResolvedValue(cached);

      // Act
      const result = await service.getAllowedTransitions('INCIDENT', 'NEW');

      // Assert
      expect(result).toBe(cached);
      expect(mockPrisma.workflowConfig.findMany).not.toHaveBeenCalled();
    });

    it('phai doc tu DB, luu cache va tra ve ket qua khi cache miss', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      const transitions = [buildTransition()];
      mockPrisma.workflowConfig.findMany.mockResolvedValue(transitions);

      // Act
      const result = await service.getAllowedTransitions('INCIDENT', 'NEW');

      // Assert
      expect(result).toEqual(transitions);
      expect(mockPrisma.workflowConfig.findMany).toHaveBeenCalledWith({
        where: { entityType: 'INCIDENT', fromStatus: 'NEW', isActive: true },
      });
      expect(mockCache.set).toHaveBeenCalledWith('workflow:INCIDENT:NEW', transitions, 600);
    });

    it('phai tra ve mang rong khi khong co transition nao tu trang thai do', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([]);

      // Act
      const result = await service.getAllowedTransitions('INCIDENT', 'CLOSED');

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ─── getTransition ────────────────────────────────────────────

  describe('getTransition', () => {
    it('phai tra ve transition khi ton tai', async () => {
      // Arrange
      const transition = buildTransition({ toStatus: 'IN_PROGRESS' });
      mockCache.get.mockResolvedValue([transition]);

      // Act
      const result = await service.getTransition('INCIDENT', 'NEW', 'IN_PROGRESS');

      // Assert
      expect(result).toEqual(transition);
    });

    it('phai tra ve null khi toStatus khong ton tai', async () => {
      // Arrange
      mockCache.get.mockResolvedValue([buildTransition({ toStatus: 'IN_PROGRESS' })]);

      // Act
      const result = await service.getTransition('INCIDENT', 'NEW', 'CLOSED');

      // Assert
      expect(result).toBeNull();
    });
  });

  // ─── assertCanTransition ──────────────────────────────────────

  describe('assertCanTransition', () => {
    it('phai throw BadRequestException (WF_001) khi transition khong ton tai trong DB', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([]);

      // Act & Assert
      await expect(
        service.assertCanTransition('INCIDENT', 'NEW', 'CLOSED', 'user-1'),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.assertCanTransition('INCIDENT', 'NEW', 'CLOSED', 'user-1'),
      ).rejects.toMatchObject({ response: { code: 'WF_001' } });
    });

    it('phai throw ForbiddenException (WF_002) khi user thieu permission', async () => {
      // Arrange — user chi co quyen read, khong co quyen update
      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([
        buildTransition({ toStatus: 'IN_PROGRESS', requiredPermission: 'incident:update:all' }),
      ]);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['incident:read:all']));

      // Act & Assert
      await expect(
        service.assertCanTransition('INCIDENT', 'NEW', 'IN_PROGRESS', 'user-1'),
      ).rejects.toThrow(ForbiddenException);

      // Reset cache mock de test tiep
      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([
        buildTransition({ toStatus: 'IN_PROGRESS', requiredPermission: 'incident:update:all' }),
      ]);
      await expect(
        service.assertCanTransition('INCIDENT', 'NEW', 'IN_PROGRESS', 'user-1'),
      ).rejects.toMatchObject({ response: { code: 'WF_002' } });
    });

    it('phai tra ve transition khi hop le va user co du quyen', async () => {
      // Arrange
      const transition = buildTransition({ toStatus: 'IN_PROGRESS' });
      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([transition]);
      // User có đúng permission yêu cầu
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:update:all']),
      );

      // Act
      const result = await service.assertCanTransition('INCIDENT', 'NEW', 'IN_PROGRESS', 'user-1');

      // Assert
      expect(result).toEqual(transition);
      expect(mockPermissionService.getUserPermissions).toHaveBeenCalledWith('user-1');
    });
  });

  // ─── getAvailableActions ──────────────────────────────────────

  describe('getAvailableActions', () => {
    it('phai chi tra ve transition ma user co quyen thuc hien', async () => {
      // Arrange
      const t1 = buildTransition({ toStatus: 'IN_PROGRESS', requiredPermission: 'incident:update:all' });
      const t2 = buildTransition({ toStatus: 'CLOSED', requiredPermission: 'incident:close:all' });

      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([t1, t2]);
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['incident:update:all']),
      );

      // Act
      const result = await service.getAvailableActions('INCIDENT', 'NEW', 'user-1');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].toStatus).toBe('IN_PROGRESS');
    });

    it('phai tra ve mang rong khi user khong co quyen gi', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.workflowConfig.findMany.mockResolvedValue([buildTransition()]);
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set());

      // Act
      const result = await service.getAvailableActions('INCIDENT', 'NEW', 'user-viewer');

      // Assert
      expect(result).toHaveLength(0);
    });
  });

  // ─── invalidateCache ──────────────────────────────────────────

  describe('invalidateCache', () => {
    it('phai xoa dung cache key theo entityType va fromStatus', async () => {
      // Act
      await service.invalidateCache('INCIDENT', 'NEW');

      // Assert
      expect(mockCache.del).toHaveBeenCalledWith('workflow:INCIDENT:NEW');
    });
  });
});
