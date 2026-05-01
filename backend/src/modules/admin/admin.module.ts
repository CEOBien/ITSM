import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { WorkflowModule } from '../../domain/workflow/workflow.module';
import { SlaDomainModule } from '../../domain/sla/sla-domain.module';
import { ApprovalModule } from '../../domain/approval/approval.module';

@Module({
  imports: [WorkflowModule, SlaDomainModule, ApprovalModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
