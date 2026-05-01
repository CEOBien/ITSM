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
            description: string | null;
            icon: string | null;
            parentId: string | null;
            orderIndex: number;
            isActive: boolean;
        }[];
        _count: {
            articles: number;
        };
    } & {
        id: string;
        name: string;
        description: string | null;
        icon: string | null;
        parentId: string | null;
        orderIndex: number;
        isActive: boolean;
    })[]>;
    createCategory(dto: CreateCategoryDto): Promise<{
        id: string;
        name: string;
        description: string | null;
        icon: string | null;
        parentId: string | null;
        orderIndex: number;
        isActive: boolean;
    }>;
    updateCategory(id: string, dto: Partial<CreateCategoryDto>): Promise<{
        id: string;
        name: string;
        description: string | null;
        icon: string | null;
        parentId: string | null;
        orderIndex: number;
        isActive: boolean;
    }>;
    deleteCategory(id: string): Promise<{
        id: string;
        name: string;
        description: string | null;
        icon: string | null;
        parentId: string | null;
        orderIndex: number;
        isActive: boolean;
    }>;
    findAll(filters: ArticleFilterDto, user: AuthUser): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        id: string;
        author: {
            id: string;
            fullName: string;
        };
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
        updatedAt: Date;
        category: {
            id: string;
            name: string;
            icon: string | null;
        } | null;
    }>>;
    create(dto: CreateArticleDto, user: AuthUser): Promise<{
        id: string;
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
        createdAt: Date;
        updatedAt: Date;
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
        author: {
            id: string;
            email: string;
            fullName: string;
        };
        category: {
            id: string;
            name: string;
            icon: string | null;
        } | null;
        reviewer: {
            id: string;
            fullName: string;
        } | null;
        id: string;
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
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(id: string, dto: UpdateArticleDto, user: AuthUser): Promise<{
        id: string;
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
        createdAt: Date;
        updatedAt: Date;
    }>;
    transition(id: string, dto: TransitionArticleDto, user: AuthUser): Promise<{
        id: string;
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
        createdAt: Date;
        updatedAt: Date;
    }>;
    getVersions(id: string): Promise<({
        author: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        title: string;
        content: string;
        authorId: string;
        createdAt: Date;
        articleId: string;
        version: number;
        note: string | null;
    })[]>;
    feedback(id: string, dto: FeedbackDto, user: AuthUser): Promise<{
        success: boolean;
    }>;
}
