/**
 * Workflow tests cho Knowledge Management
 *
 * Mô phỏng toàn bộ vòng đời bài viết tri thức với từng role:
 *
 * L2_AGENT / KNOWLEDGE_REVIEWER  → tạo DRAFT
 * L2_AGENT                       → gửi duyệt → REVIEW
 * KNOWLEDGE_REVIEWER             → duyệt → PUBLISHED
 * KNOWLEDGE_REVIEWER             → từ chối → DRAFT
 * KNOWLEDGE_REVIEWER             → lưu trữ → ARCHIVED
 *
 * END_USER / L1_AGENT            → chỉ xem PUBLISHED
 * L2_AGENT / REVIEWER            → xem tất cả trạng thái
 *
 * Quyền theo role:
 *   knowledge:read        → xem PUBLISHED
 *   knowledge:write       → tạo, sửa, gửi duyệt (DRAFT → REVIEW)
 *   knowledge:review      → duyệt, xuất bản, lưu trữ
 *   knowledge:manage      → quản lý danh mục
 */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';

// ─── Role permissions ──────────────────────────────────────────────────────────

const ROLE_PERMISSIONS = {
  end_user: new Set(['knowledge:read:all']),
  l1_agent: new Set(['knowledge:read:all']),
  l2_agent: new Set([
    'knowledge:read:all',
    'knowledge:write:all',
  ]),
  knowledge_reviewer: new Set([
    'knowledge:read:all',
    'knowledge:write:all',
    'knowledge:review:all',
    'knowledge:manage:all',
  ]),
  incident_manager: new Set([
    'knowledge:read:all',
    'knowledge:write:all',
    'knowledge:review:all',
  ]),
  viewer: new Set(['knowledge:read:all']),
};

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockPrisma = {
  knowledgeArticle: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), count: jest.fn() },
  knowledgeVersion: { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn() },
  knowledgeCategory: { findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
  articleFeedback: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  $transaction: jest.fn(),
};

const mockSystemConfig = { get: jest.fn() };
const mockPermissionService = { getUserPermissions: jest.fn() };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeArticle = (overrides: Record<string, unknown> = {}) => ({
  id: 'art-wf-1',
  articleNo: 'KB-2026-0001',
  title: 'Hướng dẫn đặt lại mật khẩu Core Banking',
  summary: 'Các bước đặt lại mật khẩu khi quên',
  content: '## Bước 1...',
  type: 'HOW_TO',
  status: 'DRAFT',
  tags: ['mật khẩu', 'core banking'],
  viewCount: 0,
  helpfulCount: 0,
  notHelpfulCount: 0,
  authorId: 'user-l2-1',
  reviewerId: null as string | null,
  categoryId: 'cat-1',
  publishedAt: null as Date | null,
  archivedAt: null as Date | null,
  createdAt: new Date(),
  updatedAt: new Date(),
  category: { id: 'cat-1', name: 'Hướng dẫn', icon: 'BookOpen' },
  author: { id: 'user-l2-1', fullName: 'Lê Văn L2', email: 'l2@bank.com' },
  reviewer: null,
  ...overrides,
});

const permOf = (role: keyof typeof ROLE_PERMISSIONS) => ROLE_PERMISSIONS[role];

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('Knowledge Workflow — toàn bộ vòng đời bài viết', () => {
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

    mockPrisma.$transaction.mockImplementation(
      (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma),
    );
    mockSystemConfig.get.mockResolvedValue('KB');
  });

  afterEach(() => jest.clearAllMocks());

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 1 — Tạo bài viết
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 1 — Tạo bài viết DRAFT', () => {
    beforeEach(() => {
      mockPrisma.knowledgeArticle.count.mockResolvedValue(0);
      mockPrisma.knowledgeArticle.create.mockResolvedValue(makeArticle({ status: 'DRAFT' }));
      mockPrisma.knowledgeVersion.create.mockResolvedValue({});
    });

    it('[l2_agent] tao bai viet → DRAFT', async () => {
      const article = await service.create(
        { title: 'Bài hướng dẫn', content: '## Nội dung', type: 'HOW_TO' },
        'user-l2-1',
      );
      expect(article.status).toBe('DRAFT');
    });

    it('[knowledge_reviewer] tao bai viet → DRAFT', async () => {
      const article = await service.create(
        { title: 'Quy trình xử lý', content: '## Quy trình', type: 'PROCESS' },
        'user-reviewer-1',
      );
      expect(article.status).toBe('DRAFT');
    });

    it('[end_user] khong co knowledge:write nen bi chan boi guard (xac nhan permission)', () => {
      expect(permOf('end_user').has('knowledge:write:all')).toBe(false);
    });

    it('[l1_agent] khong co knowledge:write nen bi chan boi guard (xac nhan permission)', () => {
      expect(permOf('l1_agent').has('knowledge:write:all')).toBe(false);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 2 — Xem bài viết theo quyền
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 2 — Xem danh sách theo viewerRole', () => {
    beforeEach(() => {
      mockPrisma.knowledgeArticle.findMany.mockResolvedValue([]);
      mockPrisma.knowledgeArticle.count.mockResolvedValue(0);
    });

    it('[end_user / l1_agent / viewer] viewerRole=reader → chi xem PUBLISHED', async () => {
      await service.findAll({ page: 1, pageSize: 20 }, 'reader');

      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBe('PUBLISHED');
    });

    it('[l2_agent] viewerRole=author → thay moi trang thai (de quan ly bai cua minh)', async () => {
      await service.findAll({ page: 1, pageSize: 20 }, 'author');

      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBeUndefined();
    });

    it('[knowledge_reviewer] viewerRole=author → thay moi trang thai', async () => {
      await service.findAll({ page: 1, pageSize: 20 }, 'author');

      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBeUndefined(); // không filter status
    });

    it('[l2_agent] loc theo status=DRAFT chi thay bai nhap', async () => {
      await service.findAll({ page: 1, pageSize: 20, status: 'DRAFT' }, 'author');

      const whereArg = mockPrisma.knowledgeArticle.findMany.mock.calls[0][0].where;
      expect(whereArg.status).toBe('DRAFT');
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 3 — L2_AGENT gửi bài đi duyệt (DRAFT → REVIEW)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 3 — Gửi bài duyệt (DRAFT → REVIEW)', () => {
    it('[l2_agent] co knowledge:write → gui DRAFT → REVIEW thanh cong', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(makeArticle({ status: 'REVIEW' }));

      const result = await service.transition('art-wf-1', { toStatus: 'REVIEW' }, 'user-l2-1');

      expect(mockPrisma.knowledgeArticle.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'REVIEW' }),
        }),
      );
    });

    it('[knowledge_reviewer] co ca write va review → gui DRAFT → REVIEW thanh cong', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('knowledge_reviewer'));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(makeArticle({ status: 'REVIEW' }));

      await service.transition('art-wf-1', { toStatus: 'REVIEW' }, 'user-reviewer-1');

      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('REVIEW');
    });

    it('[end_user] chi co knowledge:read → ForbiddenException khi gui duyet', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('end_user'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'REVIEW' }, 'user-enduser-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[l1_agent] chi co knowledge:read → ForbiddenException khi gui duyet', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'DRAFT' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'REVIEW' }, 'user-l1-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 4 — KNOWLEDGE_REVIEWER duyệt và xuất bản (REVIEW → PUBLISHED)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 4 — Duyệt và xuất bản (REVIEW → PUBLISHED)', () => {
    it('[knowledge_reviewer] co knowledge:review → xuat ban bai → PUBLISHED', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('knowledge_reviewer'));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(
        makeArticle({ status: 'PUBLISHED', reviewerId: 'user-reviewer-1', publishedAt: new Date() }),
      );

      const result = await service.transition('art-wf-1', { toStatus: 'PUBLISHED' }, 'user-reviewer-1');

      expect(result.status).toBe('PUBLISHED');
      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.publishedAt).toBeInstanceOf(Date);
      expect(updateArg.reviewer).toEqual({ connect: { id: 'user-reviewer-1' } });
    });

    it('[incident_manager] co knowledge:review → xuat ban bai thanh cong', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('incident_manager'));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(
        makeArticle({ status: 'PUBLISHED', reviewerId: 'user-manager-1' }),
      );

      const result = await service.transition('art-wf-1', { toStatus: 'PUBLISHED' }, 'user-manager-1');
      expect(result.status).toBe('PUBLISHED');
    });

    it('[l2_agent] chi co knowledge:write → ForbiddenException khi xuat ban', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'PUBLISHED' }, 'user-l2-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[l1_agent] chi co knowledge:read → ForbiddenException khi xuat ban', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'PUBLISHED' }, 'user-l1-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 4b — Từ chối (REVIEW → DRAFT)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 4b — Từ chối bài viết (REVIEW → DRAFT)', () => {
    it('[knowledge_reviewer] tu choi → tra ve DRAFT de tac gia sua lai', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('knowledge_reviewer'));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(makeArticle({ status: 'DRAFT' }));

      const result = await service.transition('art-wf-1', { toStatus: 'DRAFT' }, 'user-reviewer-1');
      expect(result.status).toBe('DRAFT');
    });

    it('[l2_agent] khong co review quyen → ForbiddenException khi tu choi REVIEW → DRAFT', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'DRAFT' }, 'user-l2-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 5 — Lưu trữ bài viết (PUBLISHED → ARCHIVED)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 5 — Lưu trữ bài viết (PUBLISHED → ARCHIVED)', () => {
    it('[knowledge_reviewer] luu tru bai da xuat ban', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'PUBLISHED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('knowledge_reviewer'));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(makeArticle({ status: 'ARCHIVED', archivedAt: new Date() }));

      const result = await service.transition('art-wf-1', { toStatus: 'ARCHIVED' }, 'user-reviewer-1');

      expect(result.status).toBe('ARCHIVED');
      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.archivedAt).toBeInstanceOf(Date);
    });

    it('[l2_agent] khong the luu tru bai da xuat ban (thieu review quyen)', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'PUBLISHED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l2_agent'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'ARCHIVED' }, 'user-l2-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('[l1_agent] khong the luu tru bai', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'PUBLISHED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('l1_agent'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'ARCHIVED' }, 'user-l1-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('khong the chuyen ARCHIVED sang PUBLISHED truc tiep (khong hop le)', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'ARCHIVED' }));
      mockPermissionService.getUserPermissions.mockResolvedValue(permOf('knowledge_reviewer'));

      await expect(
        service.transition('art-wf-1', { toStatus: 'PUBLISHED' }, 'user-reviewer-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('khong the sua bai ARCHIVED', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'ARCHIVED' }));

      await expect(
        service.update('art-wf-1', { title: 'Tiêu đề mới' }, 'user-reviewer-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 6 — Sửa bài viết đã xuất bản → về DRAFT
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 6 — Sửa bài PUBLISHED → tự động về DRAFT', () => {
    it('[l2_agent] sua bai PUBLISHED → status tu dong ve DRAFT', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'PUBLISHED' }));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(makeArticle({ status: 'DRAFT', title: 'Tiêu đề mới' }));
      mockPrisma.knowledgeVersion.findFirst.mockResolvedValue({ version: 1 });
      mockPrisma.knowledgeVersion.create.mockResolvedValue({});

      await service.update('art-wf-1', { title: 'Tiêu đề mới' }, 'user-l2-1');

      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('DRAFT'); // phải về DRAFT khi sửa bài đã xuất bản
    });

    it('[l2_agent] sua bai DRAFT → giu nguyen status DRAFT', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'DRAFT' }));
      mockPrisma.knowledgeArticle.update.mockResolvedValue(makeArticle({ status: 'DRAFT', title: 'Cập nhật' }));
      mockPrisma.knowledgeVersion.findFirst.mockResolvedValue({ version: 1 });
      mockPrisma.knowledgeVersion.create.mockResolvedValue({});

      await service.update('art-wf-1', { title: 'Cập nhật' }, 'user-l2-1');

      const updateArg = mockPrisma.knowledgeArticle.update.mock.calls[0][0].data;
      expect(updateArg.status).toBe('DRAFT'); // DRAFT giữ nguyên
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // BƯỚC 7 — Đánh giá bài viết (chỉ PUBLISHED)
  // ══════════════════════════════════════════════════════════════════

  describe('Bước 7 — Đánh giá bài viết (feedback)', () => {
    it('[end_user] danh gia bai PUBLISHED helpful=true', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'PUBLISHED' }));
      mockPrisma.articleFeedback.findUnique.mockResolvedValue(null);
      mockPrisma.articleFeedback.create.mockResolvedValue({});
      mockPrisma.knowledgeArticle.update.mockResolvedValue({});

      const result = await service.submitFeedback('art-wf-1', 'user-enduser-1', { helpful: true });

      expect(result).toEqual({ success: true });
      expect(mockPrisma.knowledgeArticle.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { helpfulCount: { increment: 1 } } }),
      );
    });

    it('[l1_agent] danh gia bai PUBLISHED', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'PUBLISHED' }));
      mockPrisma.articleFeedback.findUnique.mockResolvedValue(null);
      mockPrisma.articleFeedback.create.mockResolvedValue({});
      mockPrisma.knowledgeArticle.update.mockResolvedValue({});

      const result = await service.submitFeedback('art-wf-1', 'user-l1-1', { helpful: false });

      expect(result).toEqual({ success: true });
    });

    it('[any role] khong the danh gia bai DRAFT', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'DRAFT' }));

      await expect(
        service.submitFeedback('art-wf-1', 'user-l1-1', { helpful: true }),
      ).rejects.toThrow(BadRequestException);
    });

    it('[any role] khong the danh gia bai REVIEW', async () => {
      mockPrisma.knowledgeArticle.findUnique.mockResolvedValue(makeArticle({ status: 'REVIEW' }));

      await expect(
        service.submitFeedback('art-wf-1', 'user-l2-1', { helpful: true }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ══════════════════════════════════════════════════════════════════
  // KIỂM TRA permission set theo role
  // ══════════════════════════════════════════════════════════════════

  describe('Kiểm tra permission set Knowledge theo role', () => {
    it('end_user va l1_agent chi co knowledge:read (khong viet, khong duyet)', () => {
      for (const role of ['end_user', 'l1_agent'] as const) {
        const perms = permOf(role);
        expect(perms.has('knowledge:read:all')).toBe(true);
        expect(perms.has('knowledge:write:all')).toBe(false);
        expect(perms.has('knowledge:review:all')).toBe(false);
      }
    });

    it('l2_agent co read + write nhung khong co review', () => {
      const perms = permOf('l2_agent');
      expect(perms.has('knowledge:read:all')).toBe(true);
      expect(perms.has('knowledge:write:all')).toBe(true);
      expect(perms.has('knowledge:review:all')).toBe(false);
    });

    it('knowledge_reviewer co day du quyen (read + write + review + manage)', () => {
      const perms = permOf('knowledge_reviewer');
      expect(perms.has('knowledge:read:all')).toBe(true);
      expect(perms.has('knowledge:write:all')).toBe(true);
      expect(perms.has('knowledge:review:all')).toBe(true);
      expect(perms.has('knowledge:manage:all')).toBe(true);
    });

    it('incident_manager co read + write + review nhung khong co manage', () => {
      const perms = permOf('incident_manager');
      expect(perms.has('knowledge:review:all')).toBe(true);
      expect(perms.has('knowledge:manage:all')).toBe(false);
    });

    it('viewer chi co knowledge:read', () => {
      const perms = permOf('viewer');
      expect(perms.has('knowledge:read:all')).toBe(true);
      expect(perms.has('knowledge:write:all')).toBe(false);
    });
  });
});
