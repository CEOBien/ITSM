import { Module } from '@nestjs/common';
import { IncidentService } from './incident.service';
import { IncidentController } from './incident.controller';
import { WorkflowModule } from '../../domain/workflow/workflow.module';
import { SlaDomainModule } from '../../domain/sla/sla-domain.module';
import { PriorityModule } from '../../domain/priority/priority.module';
import { AssignmentGroupModule } from '../assignment-group/assignment-group.module';
import { PermissionModule } from '../../domain/permission/permission.module';

@Module({
  imports: [WorkflowModule, SlaDomainModule, PriorityModule, AssignmentGroupModule, PermissionModule],
  controllers: [IncidentController],
  providers: [IncidentService],
  exports: [IncidentService],
})
export class IncidentModule {}
