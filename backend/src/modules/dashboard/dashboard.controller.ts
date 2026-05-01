import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'Tổng hợp: ticket mở, vi phạm SLA, CR đang chờ' })
  getSummary() {
    return this.dashboardService.getSummary();
  }

  @Get('sla-report')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'Báo cáo tỷ lệ tuân thủ SLA theo độ ưu tiên' })
  @ApiQuery({ name: 'from', required: false, example: '2026-01-01' })
  @ApiQuery({ name: 'to', required: false, example: '2026-12-31' })
  getSlaReport(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 3_600_000);
    const toDate = to ? new Date(to) : new Date();
    return this.dashboardService.getSlaReport(fromDate, toDate);
  }

  @Get('mttr')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'MTTR (Mean Time to Resolve) theo độ ưu tiên — đơn vị phút' })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  getMttr(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 3_600_000);
    const toDate = to ? new Date(to) : new Date();
    return this.dashboardService.getMttr(fromDate, toDate);
  }

  @Get('incident-trend')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'Xu hướng số lượng sự cố theo ngày' })
  @ApiQuery({ name: 'from', required: false, example: '2026-01-01' })
  @ApiQuery({ name: 'to', required: false, example: '2026-12-31' })
  getIncidentTrend(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const toDate = to ? new Date(to) : new Date();
    const fromDate = from ? new Date(from) : new Date(Date.now() - 14 * 24 * 3_600_000);
    return this.dashboardService.getIncidentTrend(fromDate, toDate);
  }

  @Get('incident-by-priority')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'Phân bổ sự cố đang mở theo độ ưu tiên' })
  getIncidentByPriority() {
    return this.dashboardService.getIncidentByPriority();
  }

  @Get('incident-by-status')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'Phân bổ sự cố theo trạng thái' })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  getIncidentByStatus(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(to) : undefined;
    return this.dashboardService.getIncidentByStatus(fromDate, toDate);
  }

  @Get('change-by-status')
  @RequirePermission('dashboard', 'read')
  @ApiOperation({ summary: 'Phân bổ yêu cầu thay đổi theo trạng thái' })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  getChangeByStatus(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(to) : undefined;
    return this.dashboardService.getChangeByStatus(fromDate, toDate);
  }
}
