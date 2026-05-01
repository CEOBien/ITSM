import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MonitorService } from './monitor.service';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Monitor')
@ApiBearerAuth()
@Controller('monitor')
export class MonitorController {
  constructor(private readonly service: MonitorService) {}

  @Get()
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Lấy thông số giám sát hệ thống' })
  getMetrics() {
    return this.service.getMetrics();
  }
}
