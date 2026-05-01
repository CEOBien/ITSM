import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ---- Workflow Config ----
  @Get('workflow-configs')
  @RequirePermission('config', 'workflow')
  @ApiOperation({ summary: 'Lấy danh sách cấu hình workflow' })
  getWorkflowConfigs(@Query('entityType') entityType?: string) {
    return this.adminService.getWorkflowConfigs(entityType);
  }

  @Patch('workflow-configs/:id')
  @RequirePermission('config', 'workflow')
  @ApiOperation({ summary: 'Cập nhật cấu hình workflow' })
  updateWorkflowConfig(@Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.adminService.updateWorkflowConfig(id, data as Parameters<AdminService['updateWorkflowConfig']>[1]);
  }

  // ---- SLA Rules ----
  @Get('sla-rules')
  @RequirePermission('config', 'sla')
  @ApiOperation({ summary: 'Lấy danh sách quy tắc SLA' })
  getSlaRules() {
    return this.adminService.getSlaRules();
  }

  @Patch('sla-rules/:id')
  @RequirePermission('config', 'sla')
  @ApiOperation({ summary: 'Cập nhật quy tắc SLA' })
  updateSlaRule(@Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.adminService.updateSlaRule(id, data as Parameters<AdminService['updateSlaRule']>[1]);
  }

  // ---- Approval Config ----
  @Get('approval-configs')
  @RequirePermission('config', 'workflow')
  @ApiOperation({ summary: 'Lấy danh sách cấu hình phê duyệt' })
  getApprovalConfigs() {
    return this.adminService.getApprovalConfigs();
  }

  @Patch('approval-configs/:id')
  @RequirePermission('config', 'workflow')
  @ApiOperation({ summary: 'Cập nhật cấu hình phê duyệt' })
  updateApprovalConfig(@Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.adminService.updateApprovalConfig(id, data as Parameters<AdminService['updateApprovalConfig']>[1]);
  }

  // ---- System Configs ----
  @Get('system-configs')
  @RequirePermission('config', 'sla')
  @ApiOperation({ summary: 'Lấy danh sách cấu hình hệ thống' })
  getSystemConfigs() {
    return this.adminService.getSystemConfigs();
  }

  @Patch('system-configs/:key')
  @RequirePermission('config', 'sla')
  @ApiOperation({ summary: 'Cập nhật cấu hình hệ thống' })
  updateSystemConfig(
    @Param('key') key: string,
    @Body('value') value: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.adminService.updateSystemConfig(key, value, user.id);
  }

  // ---- Lookup Values ----
  @Get('lookup-values')
  @ApiOperation({ summary: 'Lấy danh sách lookup values' })
  getLookupValues(@Query('groupCode') groupCode?: string) {
    return this.adminService.getLookupValues(groupCode);
  }

  @Post('lookup-values')
  @RequirePermission('config', 'workflow')
  @ApiOperation({ summary: 'Thêm lookup value mới' })
  createLookupValue(@Body() data: Parameters<AdminService['createLookupValue']>[0]) {
    return this.adminService.createLookupValue(data);
  }

  // ---- Roles & Permissions ----
  @Get('roles')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Lấy danh sách roles' })
  getRoles() {
    return this.adminService.getRoles();
  }

  @Get('permissions')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Lấy danh sách permissions' })
  getPermissions() {
    return this.adminService.getPermissions();
  }

  @Post('roles')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Tạo role mới' })
  createRole(@Body() body: { code: string; name: string; description?: string }) {
    return this.adminService.createRole(body);
  }

  @Patch('roles/:id')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Cập nhật role' })
  updateRole(@Param('id') id: string, @Body() body: { name?: string; description?: string }) {
    return this.adminService.updateRole(id, body);
  }

  @Delete('roles/:id')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Xoá role (chỉ role không phải system)' })
  deleteRole(@Param('id') id: string) {
    return this.adminService.deleteRole(id);
  }

  @Put('roles/:id/permissions')
  @RequirePermission('config', 'rbac')
  @ApiOperation({ summary: 'Gán danh sách permissions cho role (thay thế toàn bộ)' })
  setRolePermissions(@Param('id') id: string, @Body() body: { permissionIds: string[] }) {
    return this.adminService.setRolePermissions(id, body.permissionIds);
  }

  // ---- Notification Templates ----
  @Get('notification-templates')
  @RequirePermission('config', 'notification')
  @ApiOperation({ summary: 'Lấy danh sách mẫu thông báo' })
  getNotificationTemplates() {
    return this.adminService.getNotificationTemplates();
  }

  @Patch('notification-templates/:code')
  @RequirePermission('config', 'notification')
  @ApiOperation({ summary: 'Cập nhật mẫu thông báo' })
  updateNotificationTemplate(@Param('code') code: string, @Body() data: Record<string, unknown>) {
    return this.adminService.updateNotificationTemplate(code, data as Parameters<AdminService['updateNotificationTemplate']>[1]);
  }

  // ---- Notification Rules ----
  @Get('notification-rules')
  @RequirePermission('config', 'notification')
  @ApiOperation({ summary: 'Lấy danh sách quy tắc thông báo' })
  getNotificationRules() {
    return this.adminService.getNotificationRules();
  }

  @Patch('notification-rules/:id')
  @RequirePermission('config', 'notification')
  @ApiOperation({ summary: 'Cập nhật quy tắc thông báo (bật/tắt, đổi template)' })
  updateNotificationRule(@Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.adminService.updateNotificationRule(id, data as Parameters<AdminService['updateNotificationRule']>[1]);
  }
}
