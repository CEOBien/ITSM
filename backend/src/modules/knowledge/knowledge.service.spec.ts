/**
 * Unit tests cho KnowledgeService
 * Kiểm tra: lọc bài viết theo quyền, tạo bài, cập nhật, chuyển trạng thái,
 * phản hồi bài viết, và quản lý danh mục.
 */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';

// ─── Mock factories ────────────────────────────────────────────────────────────

const mockPrisma = {
  knowledgeArticle: {
    findMany:  jest.fn(),
    findUnique: jest.fn(),
    create:    jest.fn(),
    update:    jest.fn(),
    count:     jest.fn(),
  },
  knowledgeVersion: {
    create:    jest.fn(),
    findMany:  jest.fn(),
    findFirst: jest.fn(),
  },
  knowledgeCategory: {
    findMany:   jest.fn(),
    findFirst:  jest.fn(),
    create:     jest.fn(),
    update:     jest.fn(),
  },
  articleFeedback: {
    findUnique: jest.fn(),
    create:     jest.fn(),
    update:     jest.fn(),
  },
  $transaction: jest.fn(),
};

const mockSystemConfig = {
  get: jest.fn(),
};

const mockPermissionService = {
  getUserPermissions: jest.fn(),
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const buildArticle = (overrides: Record<string, unknown> = {}) => ({
  id: 'art-1',
  articleNo: 'KB-2026-0001',
  title: 'Cách đặt lại mật khẩu',
  summary: 'Hướng dẫn đặt lại mật khẩu tài khoản',
  content: '## Hướng dẫn\n...',
  type: 'HOW_TO',
  status: 'PUBLISHED',
  tags: ['mật khẩu', 'tài khoản'],
  viewCount: 10,
  helpfulCount: 5,
  notHelpfulCount: 1,
  authorId: 'user-l2',
  reviewerId: null as string | null,
  categoryId: 'cat-1',
  publishedAt: new Date(),
  archivedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  category: { id: 'cat-1', name: 'Hướng dẫn', icon: 'BookOpen' },
  author: { id: 'user-l2', fullName: 'Lê Văn L2', email: 'l2@bank.com' },
  reviewer: null,
  ...overrides,
});

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('KnowledgeService', () => {
  let service: KnowledgeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KnowledgeService,
        { provide: PrismaService,       useValue: mockPrisma },
        { provide: SystemConfigService, useValue: mockSystemConfig },
        { provide: PermissionService,   useValue: mockPermissionService },
      ],
    }).compile();

    service = module.get<KnowledgeService>(KnowledgeService);

    // Mặc định $transaction chạy callback ngay
    mockPrisma.$transaction.mockImplementation(
      (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma),
    );
    mockSystemConfig.get.mockResolvedValue('KB');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ══════════════════════════════════════════════════════════════════
  // findAll — lọc bài viết theo viewerRole
  // ══════════════════════════════════════════════════════════════════

  describe('findAll', () => {
    beforeEach(() => {
      mockPrisma.knowledgeArticle.findMany.mockResolvedValue([]);
      mockPrisma.knowledgeArticle.count.mockResolvedValue(0);
    });

    it('phai chi lay bai PUBLISHED khi viewerRole = reader', async () => {
      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'reader');

      // Assert
      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBe('PUBLISHED');
    });

    it('phai chi lay bai PUBLISHED khi khong truyen viewerRole', async () => {
      // Act
      await service.findAll({ page: 1, pageSize: 20 });

      // Assert
      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBe('PUBLISHED');
    });

    it('phai lay tat ca trang thai khi viewerRole = author va khong loc status', async () => {
      // Act
      await service.findAll({ page: 1, pageSize: 20 }, 'author');

      // Assert
      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBeUndefined();
    });

    it('phai loc theo status khi truyen filter.status va viewerRole = author', async () => {
      // Act
      await service.findAll({ page: 1, pageSize: 20, status: 'REVIEW' }, 'author');

      // Assert
      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBe('REVIEW');
    });

    it('phai loc theo type khi truyen filter.type', async () => {
      // Act
      await service.findAll({ page: 1, pageSize: 20, type: 'HOW_TO' }, 'reader');

      // Assert
      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.type).toBe('HOW_TO');
    });

    it('phai tim kiem full-text trong title, summary, tags', async () => {
      // Act
      await service.findAll({ page: 1, pageSize: 20, search: 'mật khẩu' }, 'reader');

      // Assert
      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.OR).toEqual(
        expect.arrayContaining([
          { title: { contains: 'mật khẩu', mode: 'insensitive' } },
          { summary: { contains: 'mật khẩu', mode: 'insensitive' } },
          { tags: { has: 'mật khẩu' } },
        ]),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // findOne — xem chi tiết bài viết
  // ══════════════════════════════════════════════════════════════════

  describe('findOne', () => {
    it('phai throw NotFoundException khi bai viet khong ton tai', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('art-999')).rejects.toThrow(NotFoundException);
    });

    it('phai tang viewCount sau khi xem bai', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle());
      mockPrisma.knowledgeArticle.update.mockResolvedValue(buildArticle({ viewCount: 11 }));
      mockPrisma.articleFeedback.findUnique.mockResolvedValue(null);

      // Act
      await service.findOne('art-1', 'user-1');

      // Assert
      expect(mockPrisma.knowledgeArticle.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ viewCount: { increment: 1 } }),
        }),
      );
    });

    it('phai tra ve myFeedback cua user neu da danh gia', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle());
      mockPrisma.knowledgeArticle.update.mockResolvedValue(buildArticle());
      mockPrisma.articleFeedback.findUnique.mockResolvedValue({ helpful: true });

      // Act
      const result = await service.findOne('art-1', 'user-1');

      // Assert
      expect(result.myFeedback).toEqual({ helpful: true });
    });

    it('phai tra ve myFeedback = null khi chua danh gia', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle());
      mockPrisma.knowledgeArticle.update.mockResolvedValue(buildArticle());
      mockPrisma.articleFeedback.findUnique.mockResolvedValue(null);

      // Act
      const result = await service.findOne('art-1', 'user-1');

      // Assert
      expect(result.myFeedback).toBeNull();
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // create — tạo bài viết mới
  // ══════════════════════════════════════════════════════════════════

  describe('create', () => {
    beforeEach(() => {
      mockPrisma.knowledgeArticle.count.mockResolvedValue(0);
      mockPrisma.knowledgeArticle.create.mockResolvedValue(buildArticle({ status: 'DRAFT' }));
      mockPrisma.knowledgeVersion.create.mockResolvedValue({});
    });

    it('phai tao bai viet voi status DRAFT mac dinh', async () => {
      // Act
      await service.create({ title: 'Bài mới', content: '...' }, 'user-l2');

      // Assert
      const createArg = mockPrisma.knowledgeArticle.create.mock.calls[0][0].data;
      expect(createArg.status).toBe('DRAFT');
      expect(createArg.authorId).toBe('user-l2');
    });

    it('phai luu phien ban 1 sau khi tao bai', async () => {
      // Act
      await service.create({ title: 'Bài mới', content: '...' }, 'user-l2');

      // Assert
      expect(mockPrisma.knowledgeVersion.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            version: 1,
            articleId: 'art-1',
            authorId: 'user-l2',
          }),
        }),
      );
    });

    it('phai dat type = HOW_TO mac dinh khi khong truyen type', async () => {
      // Act
      await service.create({ title: 'Bài mới', content: '...' }, 'user-l2');

      // Assert
      const createArg = mockPrisma.knowledgeArticle.create.mock.calls[0][0].data;
      expect(createArg.type).toBe('HOW_TO');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // update — cập nhật bài viết
  // ══════════════════════════════════════════════════════════════════

  describe('update', () => {
    it('phai throw NotFoundException khi bai viet khong ton tai', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.update('art-999', { title: 'Mới' }, 'user-l2'),
      ).rejects.toThrow(NotFoundException);
    });

    it('phai throw BadRequestException khi bai ARCHIVED', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'ARCHIVED' }));

      // Act & Assert
      await expect(
        service.update('art-1', { title: 'Mới' }, 'user-l2'),
      ).rejects.toThrow(BadRequestException);
    });

    it('phai chuyen PUBLISHED ve DRAFT khi sua bai da xuat ban', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'PUBLISHED' }));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(buildArticle({ status: 'DRAFT', title: 'Tiêu đề mới' }));
      mockPrisma.knowledgeVersion.findFirst.mockResolvedValue({ version: 1 });
      mockPrisma.knowledgeVersion.create.mockResolvedValue({});

      // Act
      const result = await service.update('art-1', { title: 'Tiêu đề mới' }, 'user-l2');

      // Assert
      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('DRAFT');
    });

    it('phai tao phien ban moi sau khi cap nhat', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'DRAFT' }));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(buildArticle({ title: 'Tiêu đề sửa' }));
      mockPrisma.knowledgeVersion.findFirst.mockResolvedValue({ version: 2 });
      mockPrisma.knowledgeVersion.create.mockResolvedValue({});

      // Act
      await service.update('art-1', { title: 'Tiêu đề sửa' }, 'user-l2');

      // Assert
      const versionArg = mockPrisma.knowledgeVersion.create.mock.calls[0][0].data;
      expect(versionArg.version).toBe(3);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // transition — chuyển trạng thái bài viết
  // ══════════════════════════════════════════════════════════════════

  describe('transition', () => {
    it('phai throw NotFoundException khi bai viet khong ton tai', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.transition('art-999', { toStatus: 'REVIEW' }, 'user-l2'),
      ).rejects.toThrow(NotFoundException);
    });

    it('phai throw BadRequestException khi transition khong hop le (ARCHIVED → PUBLISHED)', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'ARCHIVED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(new Set(['knowledge:review:all']));

      // Act & Assert
      await expect(
        service.transition('art-1', { toStatus: 'PUBLISHED' }, 'user-reviewer'),
      ).rejects.toThrow(BadRequestException);
    });

    it('phai cho phep tac gia (write) gui DRAFT → REVIEW', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['knowledge:write:all']), // chỉ có write, không có review
      );
      mockPrisma.knowledgeArticle.update.mockResolvedValue(buildArticle({ status: 'REVIEW' }));

      // Act
      const result = await service.transition('art-1', { toStatus: 'REVIEW' }, 'user-l2');

      // Assert — không throw, status được cập nhật
      expect(mockPrisma.knowledgeArticle.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'REVIEW' }),
        }),
      );
    });

    it('phai throw ForbiddenException khi user chi co read quyen gui DRAFT → REVIEW', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['knowledge:read:all']), // chỉ có read
      );

      // Act & Assert
      await expect(
        service.transition('art-1', { toStatus: 'REVIEW' }, 'user-l1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('phai cho phep reviewer REVIEW → PUBLISHED va ghi reviewerId + publishedAt', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['knowledge:review:all']),
      );
      mockPrisma.knowledgeArticle.update.mockResolvedValue(
        buildArticle({ status: 'PUBLISHED', reviewerId: 'user-reviewer' }),
      );

      // Act
      await service.transition('art-1', { toStatus: 'PUBLISHED' }, 'user-reviewer');

      // Assert
      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('PUBLISHED');
      expect(updateArg.publishedAt).toBeInstanceOf(Date);
      expect(updateArg.reviewer).toEqual({ connect: { id: 'user-reviewer' } });
    });

    it('phai throw ForbiddenException khi user chi co write quyen chuyen REVIEW → PUBLISHED', async () => {
      // Arrange — write không đủ quyền duyệt bài
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['knowledge:write:all']),
      );

      // Act & Assert
      await expect(
        service.transition('art-1', { toStatus: 'PUBLISHED' }, 'user-l2'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('phai ghi archivedAt khi chuyen sang ARCHIVED', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'PUBLISHED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(
        new Set(['knowledge:review:all']),
      );
      mockPrisma.knowledgeArticle.update.mockResolvedValue(
        buildArticle({ status: 'ARCHIVED' }),
      );

      // Act
      await service.transition('art-1', { toStatus: 'ARCHIVED' }, 'user-reviewer');

      // Assert
      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.archivedAt).toBeInstanceOf(Date);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // submitFeedback — đánh giá bài viết
  // ══════════════════════════════════════════════════════════════════

  describe('submitFeedback', () => {
    it('phai throw NotFoundException khi bai viet khong ton tai', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.submitFeedback('art-999', 'user-1', { helpful: true }),
      ).rejects.toThrow(NotFoundException);
    });

    it('phai throw BadRequestException khi bai viet chua duoc xuat ban', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'DRAFT' }));

      // Act & Assert
      await expect(
        service.submitFeedback('art-1', 'user-1', { helpful: true }),
      ).rejects.toThrow(BadRequestException);
    });

    it('phai tao feedback moi khi chua danh gia lan nao', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'PUBLISHED' }));
      mockPrisma.articleFeedback.findUnique.mockResolvedValue(null);
      mockPrisma.articleFeedback.create.mockResolvedValue({});
      mockPrisma.knowledgeArticle.update.mockResolvedValue({});

      // Act
      const result = await service.submitFeedback('art-1', 'user-new', { helpful: true });

      // Assert
      expect(mockPrisma.articleFeedback.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            articleId: 'art-1',
            userId: 'user-new',
            helpful: true,
          }),
        }),
      );
      expect(mockPrisma.knowledgeArticle.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { helpfulCount: { increment: 1 } },
        }),
      );
      expect(result).toEqual({ success: true });
    });

    it('phai hoan nguoc dem cu truoc khi cap nhat khi thay doi danh gia', async () => {
      // Arrange — đang đánh giá "helpful", đổi sang "không helpful"
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'PUBLISHED' }));
      mockPrisma.articleFeedback.findUnique.mockResolvedValue({ helpful: true }); // đã đánh giá helpful
      mockPrisma.knowledgeArticle.update.mockResolvedValue({});
      mockPrisma.articleFeedback.update.mockResolvedValue({});

      // Act
      await service.submitFeedback('art-1', 'user-1', { helpful: false });

      // Assert — lần update đầu: hoàn ngược helpful (decrement)
      const firstUpdateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(firstUpdateArg).toEqual({ helpfulCount: { decrement: 1 } });

      // lần update thứ 2: tăng notHelpfulCount
      const secondUpdateArg = mockPrisma.knowledgeArticle.update.mock.calls[1][0].data;
      expect(secondUpdateArg).toEqual({ notHelpfulCount: { increment: 1 } });
    });

    it('phai tang notHelpfulCount khi danh gia khong huu ich lan dau', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(buildArticle({ status: 'PUBLISHED' }));
      mockPrisma.articleFeedback.findUnique.mockResolvedValue(null);
      mockPrisma.articleFeedback.create.mockResolvedValue({});
      mockPrisma.knowledgeArticle.update.mockResolvedValue({});

      // Act
      await service.submitFeedback('art-1', 'user-2', { helpful: false });

      // Assert
      expect(mockPrisma.knowledgeArticle.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { notHelpfulCount: { increment: 1 } },
        }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // deleteCategory — xóa danh mục
  // ══════════════════════════════════════════════════════════════════

  describe('deleteCategory', () => {
    it('phai throw BadRequestException khi danh muc con bai viet', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.count.mockResolvedValue(3);

      // Act & Assert
      await expect(service.deleteCategory('cat-1')).rejects.toThrow(BadRequestException);
    });

    it('phai soft-delete (isActive = false) khi danh muc rong', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.count.mockResolvedValue(0);
      mockPrisma.knowledgeCategory.update.mockResolvedValue({ id: 'cat-1', isActive: false });

      // Act
      await service.deleteCategory('cat-1');

      // Assert
      expect(mockPrisma.knowledgeCategory.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cat-1' },
          data: { isActive: false },
        }),
      );
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // getSuggested — gợi ý bài viết
  // ══════════════════════════════════════════════════════════════════

  describe('getSuggested', () => {
    it('phai tra ve mang rong khi search rong', async () => {
      // Act
      const result = await service.getSuggested('');

      // Assert
      expect(result).toEqual([]);
      expect(mockPrisma.knowledgeArticle.findMany).not.toHaveBeenCalled();
    });

    it('phai tim kiem trong PUBLISHED article va sap xep theo viewCount', async () => {
      // Arrange
      mockPrisma.knowledgeArticle.findMany.mockResolvedValue([
        { id: 'art-1', articleNo: 'KB-001', title: 'Hướng dẫn VPN', type: 'HOW_TO' },
      ]);

      // Act
      const result = await service.getSuggested('VPN');

      // Assert
      expect(mockPrisma.knowledgeArticle.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'PUBLISHED' }),
          orderBy: { viewCount: 'desc' },
        }),
      );
      expect(result).toHaveLength(1);
    });
  });
});
