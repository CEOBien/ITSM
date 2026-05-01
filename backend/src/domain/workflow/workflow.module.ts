import { Module } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { ConditionRegistry } from './condition.registry';
import { PermissionModule } from '../permission/permission.module';

@Module({
  imports: [PermissionModule],
  providers: [WorkflowService, ConditionRegistry],
  exports: [WorkflowService, ConditionRegistry],
})
export class WorkflowModule {}
