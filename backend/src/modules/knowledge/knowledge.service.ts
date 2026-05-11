import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';
import { createPaginatedResult } from '../../common/dto/pagination.dto';
import type {
  CreateArticleDto,
  UpdateArticleDto,
  TransitionArticleDto,
  FeedbackDto,
  ArticleFilterDto,
  CreateCategoryDto,
} from './dto/knowledge.dto';
import type { Prisma } from '@prisma/client';

/** Trang thai hop le cua bai viet tri thuc */
const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT:     ['REVIEW', 'PUBLISHED'],
  REVIEW:    ['PUBLISHED', 'DRAFT'],
  PUBLISHED: ['ARCHIVED', 'DRAFT'],
  ARCHIVED:  ['DRAFT'],
};

@Injectable()
export class KnowledgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemConfig: SystemConfigService,
    private readonly permissionService: PermissionService,
  ) {}

  /** Proxy để controller có thể kiểm tra quyền mà không cần inject thêm PermissionService */
  async getUserPermissions(userId: string): Promise<Set<string>> {
    return this.permissionService.getUserPermissions(userId);
  }

  // ─── Categories ────────────────────────────────────────────────

  async getCategories() {
    return this.prisma.knowledgeCategory.findMany({
      where: { isActive: true },
      include: {
        children: { where: { isActive: true }, orderBy: { orderIndex: 'asc' } },
        _count: { select: { articles: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.prisma.knowledgeCategory.create({ data: dto });
  }

  async updateCategory(id: string, data: Partial<CreateCategoryDto>) {
    return this.prisma.knowledgeCategory.update({ where: { id }, data });
  }

  async deleteCategory(id: string) {
    const count = await this.prisma.knowledgeArticle.count({ where: { categoryId: id } });
    if (count > 0) throw new BadRequestException('Danh mục còn bài viết, không thể xóa');
    return this.prisma.knowledgeCategory.update({ where: { id }, data: { isActive: false } });
  }

  // ─── Articles ──────────────────────────────────────────────────

  async findAll(filters: ArticleFilterDto, viewerRole?: 'admin' | 'author' | 'reader') {
    const { page, pageSize, search, status, type, categoryId, tag } = filters;

    const where: Prisma.KnowledgeArticleWhereInput = {};

    // Nguoi dung thuong chi xem bai da published
    if (!viewerRole || viewerRole === 'reader') {
      where.status = 'PUBLISHED';
    } else if (status) {
      where.status = status;
    }

    if (type) where.type = type;
    if (categoryId) where.categoryId = categoryId;
    if (tag) where.tags = { has: tag };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.knowledgeArticle.findMany({
        where,
        select: {
          id: true, articleNo: true, title: true, summary: true,
          type: true, status: true, tags: true,
          viewCount: true, helpfulCount: true, notHelpfulCount: true,
          publishedAt: true, updatedAt: true,
          category: { select: { id: true, name: true, icon: true } },
          author: { select: { id: true, fullName: true } },
        },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
        skip: ((page ?? 1) - 1) * (pageSize ?? 20),
        take: pageSize ?? 20,
      }),
      this.prisma.knowledgeArticle.count({ where }),
    ]);

    return createPaginatedResult(data, total, page ?? 1, pageSize ?? 20);
  }

  async findOne(id: string, userId?: string) {
    const article = await this.prisma.knowledgeArticle.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, icon: true } },
        author:   { select: { id: true, fullName: true, email: true } },
        reviewer: { select: { id: true, fullName: true } },
      },
    });
    if (!article) throw new NotFoundException('Bài viết không tồn tại');

    // Tang view count khi doc
    await this.prisma.knowledgeArticle.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    // Lay feedback cua user hien tai (neu co)
    let myFeedback: { helpful: boolean } | null = null;
    if (userId) {
      const fb = await this.prisma.articleFeedback.findUnique({
        where: { articleId_userId: { articleId: id, userId } },
        select: { helpful: true },
      });
      myFeedback = fb;
    }

    return { ...article, myFeedback };
  }

  async create(dto: CreateArticleDto, authorId: string) {
    const articleNo = await this.generateArticleNo();

    const article = await this.prisma.knowledgeArticle.create({
      data: {
        articleNo,
        title:      dto.title,
        summary:    dto.summary,
        content:    dto.content,
        categoryId: dto.categoryId,
        type:       dto.type ?? 'HOW_TO',
        tags:       dto.tags ?? [],
        authorId,
        status:     'DRAFT',
      },
    });

    // Luu phien ban dau tien
    await this.prisma.knowledgeVersion.create({
      data: {
        articleId: article.id,
        version:   1,
        title:     article.title,
        content:   article.content,
        note:      'Phiên bản khởi tạo',
        authorId,
      },
    });

    return article;
  }

  async update(id: string, dto: UpdateArticleDto, actorId: string) {
    const article = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
    if (!article) throw new NotFoundException('Bài viết không tồn tại');
    if (article.status === 'ARCHIVED') throw new BadRequestException('Bài viết đã lưu trữ, không thể sửa');

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.knowledgeArticle.update({
        where: { id },
        data: {
          title:      dto.title ?? article.title,
          summary:    dto.summary ?? article.summary,
          content:    dto.content ?? article.content,
          categoryId: dto.categoryId !== undefined ? dto.categoryId : article.categoryId,
          type:       dto.type ?? article.type,
          tags:       dto.tags ?? article.tags,
          status:     article.status === 'PUBLISHED' ? 'DRAFT' : article.status, // ve draft khi sua
        },
      });

      // Luu phien ban moi
      const lastVersion = await tx.knowledgeVersion.findFirst({
        where: { articleId: id },
        orderBy: { version: 'desc' },
        select: { version: true },
      });

      await tx.knowledgeVersion.create({
        data: {
          articleId: id,
          version:   (lastVersion?.version ?? 0) + 1,
          title:     result.title,
          content:   result.content,
          note:      'Cập nhật nội dung',
          authorId:  actorId,
        },
      });

      return result;
    });

    return updated;
  }

  async transition(id: string, dto: TransitionArticleDto, actorId: string) {
    const article = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
    if (!article) throw new NotFoundException('Bài viết không tồn tại');

    const allowed = VALID_TRANSITIONS[article.status] ?? [];
    if (!allowed.includes(dto.toStatus)) {
      throw new BadRequestException(
        `Không thể chuyển từ ${article.status} sang ${dto.toStatus}`,
      );
    }

    // Phân quyền theo loại transition:
    // DRAFT → REVIEW: tác giả (knowledge:write) có thể gửi bài đi duyệt
    // Các transition còn lại: yêu cầu quyền duyệt (knowledge:review)
    const permissions = await this.permissionService.getUserPermissions(actorId);
    const canWrite  = permissions.has('knowledge:write:all') || permissions.has('knowledge:write:group') || permissions.has('knowledge:write:own');
    const canReview = permissions.has('knowledge:review:all') || permissions.has('knowledge:review:group') || permissions.has('knowledge:review:own');

    const isDraftToReview = article.status === 'DRAFT' && dto.toStatus === 'REVIEW';

    if (isDraftToReview) {
      if (!canWrite && !canReview) {
        throw new ForbiddenException('Cần quyền tạo/sửa bài viết để gửi duyệt');
      }
    } else {
      if (!canReview) {
        throw new ForbiddenException('Cần quyền duyệt bài viết để thực hiện thao tác này');
      }
    }

    const data: Prisma.KnowledgeArticleUpdateInput = { status: dto.toStatus };
    if (dto.toStatus === 'PUBLISHED') {
      data.publishedAt = new Date();
      data.reviewer = { connect: { id: actorId } };
    }
    if (dto.toStatus === 'ARCHIVED') {
      data.archivedAt = new Date();
    }

    return this.prisma.knowledgeArticle.update({ where: { id }, data });
  }

  async getVersions(articleId: string) {
    return this.prisma.knowledgeVersion.findMany({
      where: { articleId },
      include: { author: { select: { id: true, fullName: true } } },
      orderBy: { version: 'desc' },
    });
  }

  async submitFeedback(articleId: string, userId: string, dto: FeedbackDto) {
    const article = await this.prisma.knowledgeArticle.findUnique({ where: { id: articleId } });
    if (!article) throw new NotFoundException('Bài viết không tồn tại');
    if (article.status !== 'PUBLISHED') throw new BadRequestException('Chỉ có thể đánh giá bài viết đã xuất bản');

    const existing = await this.prisma.articleFeedback.findUnique({
      where: { articleId_userId: { articleId, userId } },
    });

    await this.prisma.$transaction(async (tx) => {
      if (existing) {
        // Hoan nguoc dem cu
        await tx.knowledgeArticle.update({
          where: { id: articleId },
          data: existing.helpful
            ? { helpfulCount: { decrement: 1 } }
            : { notHelpfulCount: { decrement: 1 } },
        });
        await tx.articleFeedback.update({
          where: { articleId_userId: { articleId, userId } },
          data: { helpful: dto.helpful, comment: dto.comment },
        });
      } else {
        await tx.articleFeedback.create({
          data: { articleId, userId, helpful: dto.helpful, comment: dto.comment },
        });
      }
      // Cap nhat dem moi
      await tx.knowledgeArticle.update({
        where: { id: articleId },
        data: dto.helpful
          ? { helpfulCount: { increment: 1 } }
          : { notHelpfulCount: { increment: 1 } },
      });
    });

    return { success: true };
  }

  async getSuggested(search: string, limit = 5) {
    if (!search.trim()) return [];
    return this.prisma.knowledgeArticle.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { tags: { has: search } },
          { summary: { contains: search, mode: 'insensitive' } },
        ],
      },
      select: { id: true, articleNo: true, title: true, type: true },
      take: limit,
      orderBy: { viewCount: 'desc' },
    });
  }

  private async generateArticleNo(): Promise<string> {
    const prefix = await this.systemConfig.get('TICKET_PREFIX_KB') ?? 'KB';
    const year   = new Date().getFullYear();
    const count  = await this.prisma.knowledgeArticle.count({
      where: { articleNo: { startsWith: `${prefix}-${year}-` } },
    });
    return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
  }
}
