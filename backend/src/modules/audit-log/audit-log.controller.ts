import {
  Controller,
  Get,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuditLogService } from './audit-log.service';
import { AuditLogFilterDto } from './dto/audit-log-filter.dto';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Audit Log')
@Controller('audit-logs')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  /**
   * Tra cứu audit log có phân trang
   */
  @Get()
  @RequirePermission('audit', 'read')
  @ApiOperation({ summary: 'Tra cứu lịch sử thay đổi toàn hệ thống' })
  findAll(@Query() filter: AuditLogFilterDto) {
    return this.auditLogService.findAll(filter);
  }

  /**
   * Xuất audit log ra CSV hoặc Excel tuỳ theo ?format=csv|xlsx
   */
  @Get('export')
  @RequirePermission('audit', 'export')
  @ApiOperation({ summary: 'Xuất audit log ra CSV hoặc Excel' })
  @ApiQuery({ name: 'format', enum: ['csv', 'xlsx'], required: false })
  async export(
    @Query() filter: AuditLogFilterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile | void> {
    const timestamp = new Date().toISOString().slice(0, 10);
    const fmt = filter.format ?? 'csv';

    if (fmt === 'xlsx') {
      const buffer = await this.auditLogService.exportXlsx(filter);
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="audit-log-${timestamp}.xlsx"`,
        'Content-Length': buffer.length,
      });
      return new StreamableFile(buffer);
    }

    // Mặc định: CSV
    const csv = await this.auditLogService.exportCsv(filter);
    const buffer = Buffer.from('\uFEFF' + csv, 'utf-8'); // BOM để Excel mở đúng UTF-8
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="audit-log-${timestamp}.csv"`,
      'Content-Length': buffer.length,
    });
    return new StreamableFile(buffer);
  }
}
