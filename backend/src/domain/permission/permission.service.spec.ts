import { Test, TestingModule } from '@nestjs/testing';
import { PermissionService } from './permission.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';

const mockPrisma = {
  userRole: {
    findMany: jest.fn(),
  },
};

const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
};

describe('PermissionService', () => {
  let service: PermissionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
      ],
    }).compile();

    service = module.get<PermissionService>(PermissionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── getUserPermissions ──────────────────────────────────────

  describe('getUserPermissions', () => {
    it('phai tra ve Set tu cache khi co cache', async () => {
      // Arrange
      const cached = ['incident:read:all', 'incident:create:group'];
      mockCache.get.mockResolvedValue(cached);

      // Act
      const result = await service.getUserPermissions('user-1');

      // Assert
      expect(result).toEqual(new Set(cached));
      expect(mockPrisma.userRole.findMany).not.toHaveBeenCalled();
    });

    it('phai doc tu DB, build Set va luu cache khi cache miss', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.userRole.findMany.mockResolvedValue([
        {
          role: {
            rolePermissions: [
              { permission: { resource: 'incident', action: 'read', scope: 'all' } },
              { permission: { resource: 'incident', action: 'create', scope: 'group' } },
            ],
          },
        },
      ]);

      // Act
      const result = await service.getUserPermissions('user-1');

      // Assert
      expect(result).toEqual(new Set(['incident:read:all', 'incident:create:group']));
      expect(mockCache.set).toHaveBeenCalledWith(
        'permissions:user-1',
        expect.arrayContaining(['incident:read:all', 'incident:create:group']),
        300,
      );
    });

    it('phai tra ve Set rong khi user khong co role nao', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.userRole.findMany.mockResolvedValue([]);

      // Act
      const result = await service.getUserPermissions('user-no-role');

      // Assert
      expect(result).toEqual(new Set());
    });

    it('phai gop permissions tu nhieu role cua cung mot user', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.userRole.findMany.mockResolvedValue([
        {
          role: {
            rolePermissions: [
              { permission: { resource: 'incident', action: 'read', scope: 'all' } },
            ],
          },
        },
        {
          role: {
            rolePermissions: [
              { permission: { resource: 'change', action: 'approve', scope: 'all' } },
            ],
          },
        },
      ]);

      // Act
      const result = await service.getUserPermissions('user-multi-role');

      // Assert
      expect(result.has('incident:read:all')).toBe(true);
      expect(result.has('change:approve:all')).toBe(true);
    });
  });

  // ─── getUserRoleIds ──────────────────────────────────────────

  describe('getUserRoleIds', () => {
    it('phai tra ve roleIds tu cache khi co cache', async () => {
      // Arrange
      const cached = ['role-1', 'role-2'];
      mockCache.get.mockImplementation((key: string) =>
        key === 'role_ids:user-1' ? Promise.resolve(cached) : Promise.resolve(null),
      );

      // Act
      const result = await service.getUserRoleIds('user-1');

      // Assert
      expect(result).toEqual(cached);
      expect(mockPrisma.userRole.findMany).not.toHaveBeenCalled();
    });

    it('phai doc tu DB va luu cache khi cache miss', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.userRole.findMany.mockResolvedValue([
        { roleId: 'role-1' },
        { roleId: 'role-2' },
      ]);

      // Act
      const result = await service.getUserRoleIds('user-1');

      // Assert
      expect(result).toEqual(['role-1', 'role-2']);
      expect(mockCache.set).toHaveBeenCalledWith('role_ids:user-1', ['role-1', 'role-2'], 300);
    });
  });

  // ─── can ─────────────────────────────────────────────────────

  describe('can', () => {
    const setupPermissions = (permissions: string[]) => {
      mockCache.get.mockImplementation((key: string) =>
        key.startsWith('permissions:') ? Promise.resolve(permissions) : Promise.resolve(null),
      );
    };

    it('phai tra ve true khi co quyen scope all', async () => {
      // Arrange
      setupPermissions(['incident:read:all']);

      // Act & Assert
      expect(await service.can('user-1', 'incident', 'read')).toBe(true);
    });

    it('phai tra ve true khi co quyen scope group va user thuoc nhom do', async () => {
      // Arrange
      setupPermissions(['incident:assign:group']);

      // Act & Assert
      expect(
        await service.can('user-1', 'incident', 'assign', {
          groupId: 'group-A',
          userGroupIds: ['group-A', 'group-B'],
        }),
      ).toBe(true);
    });

    it('phai tra ve false khi scope group nhung user thuoc nhom khac', async () => {
      // Arrange
      setupPermissions(['incident:assign:group']);

      // Act & Assert
      expect(
        await service.can('user-1', 'incident', 'assign', {
          groupId: 'group-C',
          userGroupIds: ['group-A', 'group-B'],
        }),
      ).toBe(false);
    });

    it('phai tra ve true khi co quyen scope own va userId trung ownerId', async () => {
      // Arrange
      setupPermissions(['incident:read:own']);

      // Act & Assert
      expect(
        await service.can('user-1', 'incident', 'read', { ownerId: 'user-1' }),
      ).toBe(true);
    });

    it('phai tra ve false khi scope own nhung ownerId la user khac', async () => {
      // Arrange
      setupPermissions(['incident:read:own']);

      // Act & Assert
      expect(
        await service.can('user-1', 'incident', 'read', { ownerId: 'user-2' }),
      ).toBe(false);
    });

    it('phai tra ve false khi khong co quyen nao phu hop', async () => {
      // Arrange
      setupPermissions(['change:read:all']);

      // Act & Assert
      expect(await service.can('user-1', 'incident', 'create')).toBe(false);
    });

    it('phai uu tien scope all truoc group va own', async () => {
      // Arrange — co ca all lan own, all phai duoc check truoc
      setupPermissions(['incident:read:all', 'incident:read:own']);

      // Act & Assert
      expect(await service.can('user-1', 'incident', 'read')).toBe(true);
    });
  });

  // ─── hasPermission ────────────────────────────────────────────

  describe('hasPermission', () => {
    it('phai tra ve true khi permission key ton tai trong Set', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(['incident:close:all']);

      // Act & Assert
      expect(await service.hasPermission('user-1', 'incident:close:all')).toBe(true);
    });

    it('phai tra ve false khi permission key khong ton tai', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(['incident:read:all']);

      // Act & Assert
      expect(await service.hasPermission('user-1', 'incident:close:all')).toBe(false);
    });
  });

  // ─── invalidateUserCache ─────────────────────────────────────

  describe('invalidateUserCache', () => {
    it('phai xoa ca hai cache key (permissions va role_ids)', async () => {
      // Act
      await service.invalidateUserCache('user-1');

      // Assert
      expect(mockCache.del).toHaveBeenCalledWith('permissions:user-1');
      expect(mockCache.del).toHaveBeenCalledWith('role_ids:user-1');
      expect(mockCache.del).toHaveBeenCalledTimes(2);
    });
  });
});
