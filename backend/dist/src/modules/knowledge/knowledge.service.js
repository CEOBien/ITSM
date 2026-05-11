"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KnowledgeService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const system_config_service_1 = require("../../domain/config/system-config.service");
const permission_service_1 = require("../../domain/permission/permission.service");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
const VALID_TRANSITIONS = {
    DRAFT: ['REVIEW', 'PUBLISHED'],
    REVIEW: ['PUBLISHED', 'DRAFT'],
    PUBLISHED: ['ARCHIVED', 'DRAFT'],
    ARCHIVED: ['DRAFT'],
};
let KnowledgeService = class KnowledgeService {
    constructor(prisma, systemConfig, permissionService) {
        this.prisma = prisma;
        this.systemConfig = systemConfig;
        this.permissionService = permissionService;
    }
    async getUserPermissions(userId) {
        return this.permissionService.getUserPermissions(userId);
    }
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
    async createCategory(dto) {
        return this.prisma.knowledgeCategory.create({ data: dto });
    }
    async updateCategory(id, data) {
        return this.prisma.knowledgeCategory.update({ where: { id }, data });
    }
    async deleteCategory(id) {
        const count = await this.prisma.knowledgeArticle.count({ where: { categoryId: id } });
        if (count > 0)
            throw new common_1.BadRequestException('Danh mục còn bài viết, không thể xóa');
        return this.prisma.knowledgeCategory.update({ where: { id }, data: { isActive: false } });
    }
    async findAll(filters, viewerRole) {
        const { page, pageSize, search, status, type, categoryId, tag } = filters;
        const where = {};
        if (!viewerRole || viewerRole === 'reader') {
            where.status = 'PUBLISHED';
        }
        else if (status) {
            where.status = status;
        }
        if (type)
            where.type = type;
        if (categoryId)
            where.categoryId = categoryId;
        if (tag)
            where.tags = { has: tag };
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
        return (0, pagination_dto_1.createPaginatedResult)(data, total, page ?? 1, pageSize ?? 20);
    }
    async findOne(id, userId) {
        const article = await this.prisma.knowledgeArticle.findUnique({
            where: { id },
            include: {
                category: { select: { id: true, name: true, icon: true } },
                author: { select: { id: true, fullName: true, email: true } },
                reviewer: { select: { id: true, fullName: true } },
            },
        });
        if (!article)
            throw new common_1.NotFoundException('Bài viết không tồn tại');
        await this.prisma.knowledgeArticle.update({
            where: { id },
            data: { viewCount: { increment: 1 } },
        });
        let myFeedback = null;
        if (userId) {
            const fb = await this.prisma.articleFeedback.findUnique({
                where: { articleId_userId: { articleId: id, userId } },
                select: { helpful: true },
            });
            myFeedback = fb;
        }
        return { ...article, myFeedback };
    }
    async create(dto, authorId) {
        const articleNo = await this.generateArticleNo();
        const article = await this.prisma.knowledgeArticle.create({
            data: {
                articleNo,
                title: dto.title,
                summary: dto.summary,
                content: dto.content,
                categoryId: dto.categoryId,
                type: dto.type ?? 'HOW_TO',
                tags: dto.tags ?? [],
                authorId,
                status: 'DRAFT',
            },
        });
        await this.prisma.knowledgeVersion.create({
            data: {
                articleId: article.id,
                version: 1,
                title: article.title,
                content: article.content,
                note: 'Phiên bản khởi tạo',
                authorId,
            },
        });
        return article;
    }
    async update(id, dto, actorId) {
        const article = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
        if (!article)
            throw new common_1.NotFoundException('Bài viết không tồn tại');
        if (article.status === 'ARCHIVED')
            throw new common_1.BadRequestException('Bài viết đã lưu trữ, không thể sửa');
        const updated = await this.prisma.$transaction(async (tx) => {
            const result = await tx.knowledgeArticle.update({
                where: { id },
                data: {
                    title: dto.title ?? article.title,
                    summary: dto.summary ?? article.summary,
                    content: dto.content ?? article.content,
                    categoryId: dto.categoryId !== undefined ? dto.categoryId : article.categoryId,
                    type: dto.type ?? article.type,
                    tags: dto.tags ?? article.tags,
                    status: article.status === 'PUBLISHED' ? 'DRAFT' : article.status,
                },
            });
            const lastVersion = await tx.knowledgeVersion.findFirst({
                where: { articleId: id },
                orderBy: { version: 'desc' },
                select: { version: true },
            });
            await tx.knowledgeVersion.create({
                data: {
                    articleId: id,
                    version: (lastVersion?.version ?? 0) + 1,
                    title: result.title,
                    content: result.content,
                    note: 'Cập nhật nội dung',
                    authorId: actorId,
                },
            });
            return result;
        });
        return updated;
    }
    async transition(id, dto, actorId) {
        const article = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
        if (!article)
            throw new common_1.NotFoundException('Bài viết không tồn tại');
        const allowed = VALID_TRANSITIONS[article.status] ?? [];
        if (!allowed.includes(dto.toStatus)) {
            throw new common_1.BadRequestException(`Không thể chuyển từ ${article.status} sang ${dto.toStatus}`);
        }
        const permissions = await this.permissionService.getUserPermissions(actorId);
        const canWrite = permissions.has('knowledge:write:all') || permissions.has('knowledge:write:group') || permissions.has('knowledge:write:own');
        const canReview = permissions.has('knowledge:review:all') || permissions.has('knowledge:review:group') || permissions.has('knowledge:review:own');
        const isDraftToReview = article.status === 'DRAFT' && dto.toStatus === 'REVIEW';
        if (isDraftToReview) {
            if (!canWrite && !canReview) {
                throw new common_1.ForbiddenException('Cần quyền tạo/sửa bài viết để gửi duyệt');
            }
        }
        else {
            if (!canReview) {
                throw new common_1.ForbiddenException('Cần quyền duyệt bài viết để thực hiện thao tác này');
            }
        }
        const data = { status: dto.toStatus };
        if (dto.toStatus === 'PUBLISHED') {
            data.publishedAt = new Date();
            data.reviewer = { connect: { id: actorId } };
        }
        if (dto.toStatus === 'ARCHIVED') {
            data.archivedAt = new Date();
        }
        return this.prisma.knowledgeArticle.update({ where: { id }, data });
    }
    async getVersions(articleId) {
        return this.prisma.knowledgeVersion.findMany({
            where: { articleId },
            include: { author: { select: { id: true, fullName: true } } },
            orderBy: { version: 'desc' },
        });
    }
    async submitFeedback(articleId, userId, dto) {
        const article = await this.prisma.knowledgeArticle.findUnique({ where: { id: articleId } });
        if (!article)
            throw new common_1.NotFoundException('Bài viết không tồn tại');
        if (article.status !== 'PUBLISHED')
            throw new common_1.BadRequestException('Chỉ có thể đánh giá bài viết đã xuất bản');
        const existing = await this.prisma.articleFeedback.findUnique({
            where: { articleId_userId: { articleId, userId } },
        });
        await this.prisma.$transaction(async (tx) => {
            if (existing) {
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
            }
            else {
                await tx.articleFeedback.create({
                    data: { articleId, userId, helpful: dto.helpful, comment: dto.comment },
                });
            }
            await tx.knowledgeArticle.update({
                where: { id: articleId },
                data: dto.helpful
                    ? { helpfulCount: { increment: 1 } }
                    : { notHelpfulCount: { increment: 1 } },
            });
        });
        return { success: true };
    }
    async getSuggested(search, limit = 5) {
        if (!search.trim())
            return [];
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
    async generateArticleNo() {
        const prefix = await this.systemConfig.get('TICKET_PREFIX_KB') ?? 'KB';
        const year = new Date().getFullYear();
        const count = await this.prisma.knowledgeArticle.count({
            where: { articleNo: { startsWith: `${prefix}-${year}-` } },
        });
        return `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;
    }
};
exports.KnowledgeService = KnowledgeService;
exports.KnowledgeService = KnowledgeService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        system_config_service_1.SystemConfigService,
        permission_service_1.PermissionService])
], KnowledgeService);
//# sourceMappingURL=knowledge.service.js.map