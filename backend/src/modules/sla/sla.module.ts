import { Module } from '@nestjs/common';
import { SlaProcessor } from './sla.processor';
import { SlaScheduler } from './sla.scheduler';

/**
 * SlaModule — kiểm tra SLA định kỳ bằng setInterval (không dùng Bull/Redis)
 */
@Module({
  providers: [SlaProcessor, SlaScheduler],
  exports: [SlaScheduler],
})
export class SlaModule {}
