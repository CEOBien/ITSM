import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserService, CreateUserDto, UpdateUserDto } from './user.service';
import { UserListQueryDto } from './dto/user-list-query.dto';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Users')
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @RequirePermission('user', 'read')
  @ApiOperation({ summary: 'Lấy danh sách người dùng' })
  findAll(@Query() query: UserListQueryDto) {
    return this.userService.findAll(query, query.search);
  }

  @Post()
  @RequirePermission('user', 'manage')
  @ApiOperation({ summary: 'Tạo người dùng mới' })
  create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  @Get(':id')
  @RequirePermission('user', 'read')
  @ApiOperation({ summary: 'Lấy chi tiết người dùng' })
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('user', 'manage')
  @ApiOperation({ summary: 'Cập nhật người dùng' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.userService.update(id, dto);
  }

  @Post(':id/roles/:roleId')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Gán role cho user' })
  assignRole(@Param('id') id: string, @Param('roleId') roleId: string) {
    return this.userService.assignRole(id, roleId);
  }

  @Delete(':id/roles/:roleId')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Thu hồi role từ user' })
  revokeRole(@Param('id') id: string, @Param('roleId') roleId: string) {
    return this.userService.revokeRole(id, roleId);
  }
}
