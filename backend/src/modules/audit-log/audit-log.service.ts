import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { createPaginatedResult, PaginatedResult } from '../../common/dto/pagination.dto';
import type { AuditLogFilterDto } from './dto/audit-log-filter.dto';
import type { AuditLog, Prisma } from '@prisma/client';
import * as ExcelJS from 'exceljs';

type AuditLogWithActor = AuditLog & {
  actor: { id: string; fullName: string; email: string } | null;
};

/**
 * AuditLogService — tra cuu va xuat lich su thay doi toan he thong
 */
@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tra cuu audit log co phan trang va filter
   */
  async findAll(filter: AuditLogFilterDto): Promise<PaginatedResult<AuditLogWithActor>> {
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

    return createPaginatedResult(data, total, filter.page, filter.pageSize);
  }

  /**
   * Xuat audit log ra CSV — khong gioi han so dong, dung Stream
   */
  async exportCsv(filter: AuditLogFilterDto): Promise<string> {
    const where = this.buildWhere(filter);

    const logs = await this.prisma.auditLog.findMany({
      where,
      include: {
        actor: { select: { fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10_000, // gioi han an toan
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

  /**
   * Xuat audit log ra Excel (xlsx) — tra ve Buffer
   */
  async exportXlsx(filter: AuditLogFilterDto): Promise<Buffer> {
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

    // Dinh nghia cot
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

    // Tieu de dam
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2EFDA' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    headerRow.height = 22;

    // Du lieu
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

    // Dong bang
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheet.columns.length },
    };

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  private buildWhere(filter: AuditLogFilterDto): Prisma.AuditLogWhereInput {
    const where: Prisma.AuditLogWhereInput = {};

    if (filter.entityType) where.entityType = filter.entityType;
    if (filter.entityId) where.entityId = filter.entityId;
    if (filter.actorId) where.actorId = filter.actorId;
    if (filter.action) where.action = { contains: filter.action, mode: 'insensitive' };
    if (filter.from ?? filter.to) {
      where.createdAt = {
        ...(filter.from ? { gte: new Date(filter.from) } : {}),
        ...(filter.to ? { lte: new Date(filter.to) } : {}),
      };
    }

    return where;
  }
}
