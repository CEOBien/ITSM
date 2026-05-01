import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';

@ApiTags('Health')
@Controller()
export class AppController {
  /**
   * Health check endpoint — public, dung cho Docker HEALTHCHECK va CI
   */
  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Kiem tra trang thai he thong' })
  health(): { status: string; timestamp: string } {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
