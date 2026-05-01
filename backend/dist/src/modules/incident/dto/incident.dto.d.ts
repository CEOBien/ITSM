import { PaginationDto } from '../../../common/dto/pagination.dto';
export declare class CreateIncidentDto {
    title: string;
    description: string;
    impactCode: string;
    urgencyCode: string;
    categoryCode: string;
    assignedGroupId?: string;
}
declare const UpdateIncidentDto_base: import("@nestjs/common").Type<Partial<CreateIncidentDto>>;
export declare class UpdateIncidentDto extends UpdateIncidentDto_base {
}
export declare class AssignIncidentDto {
    assignedGroupId: string;
    assignedUserId?: string;
    note?: string;
}
export declare class TransitionIncidentDto {
    toStatus: string;
    note?: string;
}
export declare class ResolveIncidentDto {
    resolutionNote: string;
}
export declare class TakeIncidentDto {
    note?: string;
}
export declare class TransferGroupDto {
    groupId: string;
    note?: string;
}
export declare class AddCommentDto {
    content: string;
    isInternal?: boolean;
}
export declare class AvailableActionDto {
    type: 'TRANSITION' | 'TAKE' | 'TRANSFER';
    toStatus?: string;
    label: string;
}
export declare class IncidentFilterDto extends PaginationDto {
    status?: string;
    priorityCode?: string;
    categoryCode?: string;
    assignedGroupId?: string;
    assignedUserId?: string;
    search?: string;
}
export {};
