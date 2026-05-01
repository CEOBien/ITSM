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
exports.AssignmentGroupController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const assignment_group_service_1 = require("./assignment-group.service");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
const assignment_group_dto_1 = require("./dto/assignment-group.dto");
let AssignmentGroupController = class AssignmentGroupController {
    constructor(service) {
        this.service = service;
    }
    findAll(includeInactive) {
        return this.service.findAll(includeInactive);
    }
    findOne(id) {
        return this.service.findOne(id);
    }
    getMembers(id) {
        return this.service.getGroupMembers(id);
    }
    create(dto) {
        return this.service.create(dto);
    }
    update(id, dto) {
        return this.service.update(id, dto);
    }
    deactivate(id) {
        return this.service.deactivate(id);
    }
    addMember(id, dto) {
        return this.service.addMember(id, dto);
    }
    updateRole(id, userId, dto) {
        return this.service.updateMemberRole(id, userId, dto.role);
    }
    removeMember(id, userId) {
        return this.service.removeMember(id, userId);
    }
};
exports.AssignmentGroupController = AssignmentGroupController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Danh sách nhóm xử lý' }),
    __param(0, (0, common_1.Query)('includeInactive', new common_1.ParseBoolPipe({ optional: true }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Boolean]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Chi tiết nhóm xử lý' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)(':id/members'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Danh sách thành viên có thể được phân công' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "getMembers", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Tạo nhóm xử lý mới (Admin)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [assignment_group_dto_1.CreateAssignmentGroupDto]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật thông tin nhóm' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, assignment_group_dto_1.UpdateAssignmentGroupDto]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Tắt hoạt động nhóm' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "deactivate", null);
__decorate([
    (0, common_1.Post)(':id/members'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Thêm thành viên vào nhóm' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, assignment_group_dto_1.AddMemberDto]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "addMember", null);
__decorate([
    (0, common_1.Patch)(':id/members/:userId/role'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Đổi role thành viên' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, assignment_group_dto_1.UpdateGroupMemberRoleDto]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "updateRole", null);
__decorate([
    (0, common_1.Delete)(':id/members/:userId'),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Xoá thành viên khỏi nhóm' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], AssignmentGroupController.prototype, "removeMember", null);
exports.AssignmentGroupController = AssignmentGroupController = __decorate([
    (0, swagger_1.ApiTags)('Assignment Groups'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('assignment-groups'),
    __metadata("design:paramtypes", [assignment_group_service_1.AssignmentGroupService])
], AssignmentGroupController);
//# sourceMappingURL=assignment-group.controller.js.map