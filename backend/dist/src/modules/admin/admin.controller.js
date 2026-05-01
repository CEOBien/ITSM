"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const admin_service_1 = require("./admin.service");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let AdminController = class AdminController {
    constructor(adminService) {
        this.adminService = adminService;
    }
    getWorkflowConfigs(entityType) {
        return this.adminService.getWorkflowConfigs(entityType);
    }
    updateWorkflowConfig(id, data) {
        return this.adminService.updateWorkflowConfig(id, data);
    }
    getSlaRules() {
        return this.adminService.getSlaRules();
    }
    updateSlaRule(id, data) {
        return this.adminService.updateSlaRule(id, data);
    }
    getApprovalConfigs() {
        return this.adminService.getApprovalConfigs();
    }
    updateApprovalConfig(id, data) {
        return this.adminService.updateApprovalConfig(id, data);
    }
    getSystemConfigs() {
        return this.adminService.getSystemConfigs();
    }
    updateSystemConfig(key, value, user) {
        return this.adminService.updateSystemConfig(key, value, user.id);
    }
    getLookupValues(groupCode) {
        return this.adminService.getLookupValues(groupCode);
    }
    createLookupValue(data) {
        return this.adminService.createLookupValue(data);
    }
    getRoles() {
        return this.adminService.getRoles();
    }
    getPermissions() {
        return this.adminService.getPermissions();
    }
    createRole(body) {
        return this.adminService.createRole(body);
    }
    updateRole(id, body) {
        return this.adminService.updateRole(id, body);
    }
    deleteRole(id) {
        return this.adminService.deleteRole(id);
    }
    setRolePermissions(id, body) {
        return this.adminService.setRolePermissions(id, body.permissionIds);
    }
    getNotificationTemplates() {
        return this.adminService.getNotificationTemplates();
    }
    updateNotificationTemplate(code, data) {
        return this.adminService.updateNotificationTemplate(code, data);
    }
    getNotificationRules() {
        return this.adminService.getNotificationRules();
    }
    updateNotificationRule(id, data) {
        return this.adminService.updateNotificationRule(id, data);
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('workflow-configs'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'workflow'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách cấu hình workflow' }),
    __param(0, (0, common_1.Query)('entityType')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getWorkflowConfigs", null);
__decorate([
    (0, common_1.Patch)('workflow-configs/:id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'workflow'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật cấu hình workflow' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateWorkflowConfig", null);
__decorate([
    (0, common_1.Get)('sla-rules'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'sla'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách quy tắc SLA' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSlaRules", null);
__decorate([
    (0, common_1.Patch)('sla-rules/:id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'sla'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật quy tắc SLA' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSlaRule", null);
__decorate([
    (0, common_1.Get)('approval-configs'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'workflow'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách cấu hình phê duyệt' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getApprovalConfigs", null);
__decorate([
    (0, common_1.Patch)('approval-configs/:id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'workflow'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật cấu hình phê duyệt' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateApprovalConfig", null);
__decorate([
    (0, common_1.Get)('system-configs'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'sla'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách cấu hình hệ thống' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSystemConfigs", null);
__decorate([
    (0, common_1.Patch)('system-configs/:key'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'sla'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật cấu hình hệ thống' }),
    __param(0, (0, common_1.Param)('key')),
    __param(1, (0, common_1.Body)('value')),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSystemConfig", null);
__decorate([
    (0, common_1.Get)('lookup-values'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách lookup values' }),
    __param(0, (0, common_1.Query)('groupCode')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getLookupValues", null);
__decorate([
    (0, common_1.Post)('lookup-values'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'workflow'),
    (0, swagger_1.ApiOperation)({ summary: 'Thêm lookup value mới' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createLookupValue", null);
__decorate([
    (0, common_1.Get)('roles'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách roles' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getRoles", null);
__decorate([
    (0, common_1.Get)('permissions'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách permissions' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getPermissions", null);
__decorate([
    (0, common_1.Post)('roles'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Tạo role mới' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "createRole", null);
__decorate([
    (0, common_1.Patch)('roles/:id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật role' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateRole", null);
__decorate([
    (0, common_1.Delete)('roles/:id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Xoá role (chỉ role không phải system)' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "deleteRole", null);
__decorate([
    (0, common_1.Put)('roles/:id/permissions'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Gán danh sách permissions cho role (thay thế toàn bộ)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "setRolePermissions", null);
__decorate([
    (0, common_1.Get)('notification-templates'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'notification'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách mẫu thông báo' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getNotificationTemplates", null);
__decorate([
    (0, common_1.Patch)('notification-templates/:code'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'notification'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật mẫu thông báo' }),
    __param(0, (0, common_1.Param)('code')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateNotificationTemplate", null);
__decorate([
    (0, common_1.Get)('notification-rules'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'notification'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách quy tắc thông báo' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getNotificationRules", null);
__decorate([
    (0, common_1.Patch)('notification-rules/:id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'notification'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật quy tắc thông báo (bật/tắt, đổi template)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateNotificationRule", null);
exports.AdminController = AdminController = __decorate([
    (0, swagger_1.ApiTags)('Admin'),
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_service_1.AdminService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map