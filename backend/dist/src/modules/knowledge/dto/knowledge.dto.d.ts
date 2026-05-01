import { PaginationDto } from '../../../common/dto/pagination.dto';
export declare class CreateArticleDto {
    title: string;
    summary?: string;
    content: string;
    categoryId?: string;
    type?: string;
    tags?: string[];
}
declare const UpdateArticleDto_base: import("@nestjs/common").Type<Partial<CreateArticleDto>>;
export declare class UpdateArticleDto extends UpdateArticleDto_base {
}
export declare class TransitionArticleDto {
    toStatus: string;
    note?: string;
}
export declare class FeedbackDto {
    helpful: boolean;
    comment?: string;
}
export declare class ArticleFilterDto extends PaginationDto {
    search?: string;
    status?: string;
    type?: string;
    categoryId?: string;
    tag?: string;
}
export declare class CreateCategoryDto {
    name: string;
    description?: string;
    icon?: string;
    parentId?: string;
}
export {};
