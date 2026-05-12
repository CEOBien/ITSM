import { KnowledgeService } from './knowledge.service';
import { ArticleFilterDto, CreateArticleDto, CreateCategoryDto, FeedbackDto, TransitionArticleDto, UpdateArticleDto } from './dto/knowledge.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class KnowledgeController {
    private readonly knowledgeService;
    constructor(knowledgeService: KnowledgeService);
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
    updateCategory(id: string, dto: Partial<CreateCategoryDto>): Promise<{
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
    findAll(filters: ArticleFilterDto, user: AuthUser): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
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
    create(dto: CreateArticleDto, user: AuthUser): Promise<{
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
    suggest(q: string): Promise<{
        id: string;
        articleNo: string;
        title: string;
        type: string;
    }[]>;
    findOne(id: string, user: AuthUser): Promise<{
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
    update(id: string, dto: UpdateArticleDto, user: AuthUser): Promise<{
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
    transition(id: string, dto: TransitionArticleDto, user: AuthUser): Promise<{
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
    getVersions(id: string): Promise<({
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
    feedback(id: string, dto: FeedbackDto, user: AuthUser): Promise<{
        success: boolean;
    }>;
}
