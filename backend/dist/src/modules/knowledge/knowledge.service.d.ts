import { PrismaService } from '../../infra/prisma/prisma.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';
import type { CreateArticleDto, UpdateArticleDto, TransitionArticleDto, FeedbackDto, ArticleFilterDto, CreateCategoryDto } from './dto/knowledge.dto';
export declare class KnowledgeService {
    private readonly prisma;
    private readonly systemConfig;
    private readonly permissionService;
    constructor(prisma: PrismaService, systemConfig: SystemConfigService, permissionService: PermissionService);
    getUserPermissions(userId: string): Promise<Set<string>>;
    getCategories(): Promise<({
        children: {
            id: string;
            name: string;
            parentId: string | null;
            description: string | null;
            isActive: boolean;
            orderIndex: number;
            icon: string | null;
        }[];
        _count: {
            articles: number;
        };
    } & {
        id: string;
        name: string;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        orderIndex: number;
        icon: string | null;
    })[]>;
    createCategory(dto: CreateCategoryDto): Promise<{
        id: string;
        name: string;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        orderIndex: number;
        icon: string | null;
    }>;
    updateCategory(id: string, data: Partial<CreateCategoryDto>): Promise<{
        id: string;
        name: string;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        orderIndex: number;
        icon: string | null;
    }>;
    deleteCategory(id: string): Promise<{
        id: string;
        name: string;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        orderIndex: number;
        icon: string | null;
    }>;
    findAll(filters: ArticleFilterDto, viewerRole?: 'admin' | 'author' | 'reader'): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        id: string;
        updatedAt: Date;
        articleNo: string;
        title: string;
        summary: string | null;
        type: string;
        status: string;
        tags: string[];
        viewCount: number;
        helpfulCount: number;
        notHelpfulCount: number;
        publishedAt: Date | null;
        category: {
            id: string;
            name: string;
            icon: string | null;
        } | null;
        author: {
            id: string;
            fullName: string;
        };
    }>>;
    findOne(id: string, userId?: string): Promise<{
        myFeedback: {
            helpful: boolean;
        } | null;
        category: {
            id: string;
            name: string;
            icon: string | null;
        } | null;
        author: {
            id: string;
            email: string;
            fullName: string;
        };
        reviewer: {
            id: string;
            fullName: string;
        } | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        articleNo: string;
        title: string;
        summary: string | null;
        content: string;
        categoryId: string | null;
        type: string;
        status: string;
        tags: string[];
        viewCount: number;
        helpfulCount: number;
        notHelpfulCount: number;
        authorId: string;
        reviewedBy: string | null;
        publishedAt: Date | null;
        archivedAt: Date | null;
    }>;
    create(dto: CreateArticleDto, authorId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        articleNo: string;
        title: string;
        summary: string | null;
        content: string;
        categoryId: string | null;
        type: string;
        status: string;
        tags: string[];
        viewCount: number;
        helpfulCount: number;
        notHelpfulCount: number;
        authorId: string;
        reviewedBy: string | null;
        publishedAt: Date | null;
        archivedAt: Date | null;
    }>;
    update(id: string, dto: UpdateArticleDto, actorId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        articleNo: string;
        title: string;
        summary: string | null;
        content: string;
        categoryId: string | null;
        type: string;
        status: string;
        tags: string[];
        viewCount: number;
        helpfulCount: number;
        notHelpfulCount: number;
        authorId: string;
        reviewedBy: string | null;
        publishedAt: Date | null;
        archivedAt: Date | null;
    }>;
    transition(id: string, dto: TransitionArticleDto, actorId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        articleNo: string;
        title: string;
        summary: string | null;
        content: string;
        categoryId: string | null;
        type: string;
        status: string;
        tags: string[];
        viewCount: number;
        helpfulCount: number;
        notHelpfulCount: number;
        authorId: string;
        reviewedBy: string | null;
        publishedAt: Date | null;
        archivedAt: Date | null;
    }>;
    getVersions(articleId: string): Promise<({
        author: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        title: string;
        content: string;
        authorId: string;
        version: number;
        note: string | null;
        articleId: string;
    })[]>;
    submitFeedback(articleId: string, userId: string, dto: FeedbackDto): Promise<{
        success: boolean;
    }>;
    getSuggested(search: string, limit?: number): Promise<{
        id: string;
        articleNo: string;
        title: string;
        type: string;
    }[]>;
    private generateArticleNo;
}
