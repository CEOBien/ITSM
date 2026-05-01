import { PrismaService } from '../../infra/prisma/prisma.service';
import { PaginatedResult } from '../../common/dto/pagination.dto';
import type { AuditLogFilterDto } from './dto/audit-log-filter.dto';
import type { AuditLog } from '@prisma/client';
type AuditLogWithActor = AuditLog & {
    actor: {
        id: string;
        fullName: string;
        email: string;
    } | null;
};
export declare class AuditLogService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(filter: AuditLogFilterDto): Promise<PaginatedResult<AuditLogWithActor>>;
    exportCsv(filter: AuditLogFilterDto): Promise<string>;
    exportXlsx(filter: AuditLogFilterDto): Promise<Buffer>;
    private buildWhere;
}
export {};
