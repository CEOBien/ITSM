import { StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { AuditLogService } from './audit-log.service';
import { AuditLogFilterDto } from './dto/audit-log-filter.dto';
export declare class AuditLogController {
    private readonly auditLogService;
    constructor(auditLogService: AuditLogService);
    findAll(filter: AuditLogFilterDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        id: string;
        createdAt: Date;
        action: string;
        entityType: string;
        note: string | null;
        entityId: string;
        oldValue: import("@prisma/client/runtime/client").JsonValue | null;
        newValue: import("@prisma/client/runtime/client").JsonValue | null;
        actorId: string | null;
    } & {
        actor: {
            id: string;
            fullName: string;
            email: string;
        } | null;
    }>>;
    export(filter: AuditLogFilterDto, res: Response): Promise<StreamableFile | void>;
}
