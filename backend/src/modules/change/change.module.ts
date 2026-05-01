import { Module } from '@nestjs/common';
import { ChangeService } from './change.service';
import { ChangeController } from './change.controller';
import { WorkflowModule } from '../../domain/workflow/workflow.module';
import { ApprovalModule } from '../../domain/approval/approval.module';
import { PermissionModule } from '../../domain/permission/permission.module';

@Module({
  imports: [WorkflowModule, ApprovalModule, PermissionModule],
  controllers: [ChangeController],
  providers: [ChangeService],
  exports: [ChangeService],
})
export class ChangeModule {}
