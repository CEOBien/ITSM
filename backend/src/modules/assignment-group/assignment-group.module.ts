import { Module } from '@nestjs/common';
import { AssignmentGroupController } from './assignment-group.controller';
import { AssignmentGroupService } from './assignment-group.service';

@Module({
  controllers: [AssignmentGroupController],
  providers: [AssignmentGroupService],
  exports: [AssignmentGroupService],
})
export class AssignmentGroupModule {}
