import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, ParseBoolPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AssignmentGroupService } from './assignment-group.service';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import {
  AddMemberDto,
  CreateAssignmentGroupDto,
  UpdateAssignmentGroupDto,
  UpdateGroupMemberRoleDto,
} from './dto/assignment-group.dto';

@ApiTags('Assignment Groups')
@ApiBearerAuth()
@Controller('assignment-groups')
export class AssignmentGroupController {
  constructor(private readonly service: AssignmentGroupService) {}

  @Get()
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Danh sách nhóm xử lý' })
  findAll(@Query('includeInactive', new ParseBoolPipe({ optional: true })) includeInactive?: boolean) {
    return this.service.findAll(includeInactive);
  }

  @Get(':id')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Chi tiết nhóm xử lý' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Get(':id/members')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Danh sách thành viên có thể được phân công' })
  getMembers(@Param('id') id: string) {
    return this.service.getGroupMembers(id);
  }

  @Post()
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Tạo nhóm xử lý mới (Admin)' })
  create(@Body() dto: CreateAssignmentGroupDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Cập nhật thông tin nhóm' })
  update(@Param('id') id: string, @Body() dto: UpdateAssignmentGroupDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Tắt hoạt động nhóm' })
  deactivate(@Param('id') id: string) {
    return this.service.deactivate(id);
  }

  @Post(':id/members')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Thêm thành viên vào nhóm' })
  addMember(@Param('id') id: string, @Body() dto: AddMemberDto) {
    return this.service.addMember(id, dto);
  }

  @Patch(':id/members/:userId/role')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Đổi role thành viên' })
  updateRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateGroupMemberRoleDto,
  ) {
    return this.service.updateMemberRole(id, userId, dto.role);
  }

  @Delete(':id/members/:userId')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Xoá thành viên khỏi nhóm' })
  removeMember(@Param('id') id: string, @Param('userId') userId: string) {
    return this.service.removeMember(id, userId);
  }
}
