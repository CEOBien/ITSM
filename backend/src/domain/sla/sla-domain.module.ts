import { Module } from '@nestjs/common';
import { SlaDomainService } from './sla-domain.service';

@Module({
  providers: [SlaDomainService],
  exports: [SlaDomainService],
})
export class SlaDomainModule {}
