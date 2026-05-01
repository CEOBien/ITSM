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
exports.ChangeController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const change_service_1 = require("./change.service");
const change_dto_1 = require("./dto/change.dto");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
let ChangeController = class ChangeController {
    constructor(changeService) {
        this.changeService = changeService;
    }
    findAll(filters, user) {
        return this.changeService.findAll(filters, user.id);
    }
    create(dto, user) {
        return this.changeService.create(dto, user.id);
    }
    getCalendar(from, to, user) {
        return this.changeService.getCalendar(from, to, user.id);
    }
    findOne(id, user) {
        return this.changeService.findOne(id, user.id);
    }
    getAvailableActions(id, user) {
        return this.changeService.getAvailableActionsForUser(id, user.id);
    }
    update(id, dto, user) {
        return this.changeService.update(id, dto, user.id);
    }
    submit(id, user) {
        return this.changeService.submit(id, user.id);
    }
    vote(id, dto, user) {
        return this.changeService.vote(id, dto, user.id);
    }
    schedule(id, dto, user) {
        return this.changeService.schedule(id, dto, user.id);
    }
    implement(id, user) {
        return this.changeService.implement(id, user.id);
    }
    complete(id, dto, user) {
        return this.changeService.complete(id, dto, user.id);
    }
    addComment(id, dto, user) {
        return this.changeService.addComment(id, dto, user.id);
    }
    getAuditLog(id, user) {
        return this.changeService.getAuditLog(id, user.id);
    }
};
exports.ChangeController = ChangeController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('change', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách yêu cầu thay đổi' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [change_dto_1.ChangeFilterDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('change', 'create'),
    (0, swagger_1.ApiOperation)({ summary: 'Tạo yêu cầu thay đổi mới' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [change_dto_1.CreateChangeDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('calendar'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy lịch triển khai thay đổi theo khoảng thời gian' }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "getCalendar", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy chi tiết yêu cầu thay đổi' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)(':id/available-actions'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách hành động khả dụng tại trạng thái hiện tại của CR' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ChangeController.prototype, "getAvailableActions", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'update'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật CR (chỉ được khi DRAFT)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, change_dto_1.UpdateChangeDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/submit'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'submit'),
    (0, swagger_1.ApiOperation)({ summary: 'Nộp CR để CAB xem xét' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "submit", null);
__decorate([
    (0, common_1.Post)(':id/vote'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'approve'),
    (0, swagger_1.ApiOperation)({ summary: 'CAB member bỏ phiếu phê duyệt hoặc từ chối CR' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, change_dto_1.VoteChangeDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "vote", null);
__decorate([
    (0, common_1.Post)(':id/schedule'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'schedule'),
    (0, swagger_1.ApiOperation)({ summary: 'Lên lịch triển khai' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, change_dto_1.ScheduleChangeDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "schedule", null);
__decorate([
    (0, common_1.Post)(':id/implement'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'implement'),
    (0, swagger_1.ApiOperation)({ summary: 'Bắt đầu triển khai thay đổi' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "implement", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'complete'),
    (0, swagger_1.ApiOperation)({ summary: 'Hoàn thành thay đổi' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, change_dto_1.CompleteChangeDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "complete", null);
__decorate([
    (0, common_1.Post)(':id/comments'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'comment'),
    (0, swagger_1.ApiOperation)({ summary: 'Thêm bình luận vào CR' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, change_dto_1.AddChangeCommentDto, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "addComment", null);
__decorate([
    (0, common_1.Get)(':id/audit'),
    (0, require_permission_decorator_1.RequirePermission)('change', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Xem lịch sử thay đổi của CR' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ChangeController.prototype, "getAuditLog", null);
exports.ChangeController = ChangeController = __decorate([
    (0, swagger_1.ApiTags)('Changes'),
    (0, common_1.Controller)('changes'),
    __metadata("design:paramtypes", [change_service_1.ChangeService])
], ChangeController);
//# sourceMappingURL=change.controller.js.map