import { PaginationDto } from '../../../common/dto/pagination.dto';
export declare class CreateChangeDto {
    title: string;
    description: string;
    typeCode: string;
    riskLevel: string;
    rollbackPlan: string;
    implementationPlan: string;
    orgUnitId?: string;
    scheduledAt?: string;
}
declare const UpdateChangeDto_base: import("@nestjs/common").Type<Partial<CreateChangeDto>>;
export declare class UpdateChangeDto extends UpdateChangeDto_base {
}
export declare class VoteChangeDto {
    vote: 'APPROVE' | 'REJECT';
    comment?: string;
}
export declare class ScheduleChangeDto {
    scheduledAt: string;
    note?: string;
}
export declare class CompleteChangeDto {
    note?: string;
}
export declare class AddChangeCommentDto {
    content: string;
}
export declare class ChangeFilterDto extends PaginationDto {
    status?: string;
    typeCode?: string;
    riskLevel?: string;
    createdBy?: string;
    search?: string;
}
export declare class ChangeAvailableActionDto {
    toStatus?: string;
    label?: string;
}
export {};
