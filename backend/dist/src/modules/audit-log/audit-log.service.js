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
exports.AuditLogService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
const ExcelJS = require("exceljs");
let AuditLogService = class AuditLogService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAll(filter) {
        const where = this.buildWhere(filter);
        const [data, total] = await Promise.all([
            this.prisma.auditLog.findMany({
                where,
                include: {
                    actor: { select: { id: true, fullName: true, email: true } },
                },
                orderBy: { createdAt: 'desc' },
                skip: (filter.page - 1) * filter.pageSize,
                take: filter.pageSize,
            }),
            this.prisma.auditLog.count({ where }),
        ]);
        return (0, pagination_dto_1.createPaginatedResult)(data, total, filter.page, filter.pageSize);
    }
    async exportCsv(filter) {
        const where = this.buildWhere(filter);
        const logs = await this.prisma.auditLog.findMany({
            where,
            include: {
                actor: { select: { fullName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 10_000,
        });
        const header = ['ID', 'Entity Type', 'Entity ID', 'Action', 'Actor', 'Actor Email', 'Note', 'Old Value', 'New Value', 'Created At'];
        const rows = logs.map((log) => [
            log.id,
            log.entityType,
            log.entityId,
            log.action,
            log.actor?.fullName ?? '(System)',
            log.actor?.email ?? '',
            log.note ?? '',
            log.oldValue ? JSON.stringify(log.oldValue) : '',
            log.newValue ? JSON.stringify(log.newValue) : '',
            log.createdAt.toISOString(),
        ]);
        return [header, ...rows]
            .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');
    }
    async exportXlsx(filter) {
        const where = this.buildWhere(filter);
        const logs = await this.prisma.auditLog.findMany({
            where,
            include: {
                actor: { select: { fullName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 10_000,
        });
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'ITSM System';
        workbook.created = new Date();
        const sheet = workbook.addWorksheet('Audit Log', {
            pageSetup: { fitToPage: true, fitToWidth: 1 },
        });
        sheet.columns = [
            { header: 'ID', key: 'id', width: 38 },
            { header: 'Entity Type', key: 'entityType', width: 14 },
            { header: 'Entity ID', key: 'entityId', width: 38 },
            { header: 'Action', key: 'action', width: 18 },
            { header: 'Actor', key: 'actor', width: 24 },
            { header: 'Actor Email', key: 'actorEmail', width: 28 },
            { header: 'Note', key: 'note', width: 32 },
            { header: 'Old Value', key: 'oldValue', width: 40 },
            { header: 'New Value', key: 'newValue', width: 40 },
            { header: 'Created At', key: 'createdAt', width: 22 },
        ];
        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE2EFDA' },
        };
        headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        headerRow.height = 22;
        for (const log of logs) {
            sheet.addRow({
                id: log.id,
                entityType: log.entityType,
                entityId: log.entityId,
                action: log.action,
                actor: log.actor?.fullName ?? '(System)',
                actorEmail: log.actor?.email ?? '',
                note: log.note ?? '',
                oldValue: log.oldValue ? JSON.stringify(log.oldValue) : '',
                newValue: log.newValue ? JSON.stringify(log.newValue) : '',
                createdAt: log.createdAt.toISOString(),
            });
        }
        sheet.autoFilter = {
            from: { row: 1, column: 1 },
            to: { row: 1, column: sheet.columns.length },
        };
        const arrayBuffer = await workbook.xlsx.writeBuffer();
        return Buffer.from(arrayBuffer);
    }
    buildWhere(filter) {
        const where = {};
        if (filter.entityType)
            where.entityType = filter.entityType;
        if (filter.entityId)
            where.entityId = filter.entityId;
        if (filter.actorId)
            where.actorId = filter.actorId;
        if (filter.action)
            where.action = { contains: filter.action, mode: 'insensitive' };
        if (filter.from ?? filter.to) {
            where.createdAt = {
                ...(filter.from ? { gte: new Date(filter.from) } : {}),
                ...(filter.to ? { lte: new Date(filter.to) } : {}),
            };
        }
        return where;
    }
};
exports.AuditLogService = AuditLogService;
exports.AuditLogService = AuditLogService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuditLogService);
//# sourceMappingURL=audit-log.service.js.map