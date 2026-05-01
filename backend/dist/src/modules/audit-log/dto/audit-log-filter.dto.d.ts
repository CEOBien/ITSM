import { PaginationDto } from '../../../common/dto/pagination.dto';
export declare class AuditLogFilterDto extends PaginationDto {
    entityType?: string;
    entityId?: string;
    actorId?: string;
    action?: string;
    from?: string;
    to?: string;
    format?: 'json' | 'csv' | 'xlsx';
}
