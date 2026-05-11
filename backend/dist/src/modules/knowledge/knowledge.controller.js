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
exports.KnowledgeController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const knowledge_service_1 = require("./knowledge.service");
const knowledge_dto_1 = require("./dto/knowledge.dto");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let KnowledgeController = class KnowledgeController {
    constructor(knowledgeService) {
        this.knowledgeService = knowledgeService;
    }
    getCategories() {
        return this.knowledgeService.getCategories();
    }
    createCategory(dto) {
        return this.knowledgeService.createCategory(dto);
    }
    updateCategory(id, dto) {
        return this.knowledgeService.updateCategory(id, dto);
    }
    deleteCategory(id) {
        return this.knowledgeService.deleteCategory(id);
    }
    async findAll(filters, user) {
        let viewerRole = 'reader';
        if (user) {
            const permissions = await this.knowledgeService.getUserPermissions(user.id);
            const canReview = permissions.has('knowledge:review:all') || permissions.has('knowledge:review:group');
            const canManage = permissions.has('knowledge:manage:all');
            const canWrite = permissions.has('knowledge:write:all') || permissions.has('knowledge:write:group');
            if (canReview || canManage || canWrite)
                viewerRole = 'author';
        }
        return this.knowledgeService.findAll(filters, viewerRole);
    }
    create(dto, user) {
        return this.knowledgeService.create(dto, user.id);
    }
    suggest(q) {
        return this.knowledgeService.getSuggested(q ?? '');
    }
    findOne(id, user) {
        return this.knowledgeService.findOne(id, user?.id);
    }
    update(id, dto, user) {
        return this.knowledgeService.update(id, dto, user.id);
    }
    transition(id, dto, user) {
        return this.knowledgeService.transition(id, dto, user.id);
    }
    getVersions(id) {
        return this.knowledgeService.getVersions(id);
    }
    feedback(id, dto, user) {
        return this.knowledgeService.submitFeedback(id, user.id, dto);
    }
};
exports.KnowledgeController = KnowledgeController;
__decorate([
    (0, common_1.Get)('categories'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh mục tri thức' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "getCategories", null);
__decorate([
    (0, common_1.Post)('categories'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Tạo danh mục mới' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [knowledge_dto_1.CreateCategoryDto]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "createCategory", null);
__decorate([
    (0, common_1.Patch)('categories/:id'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật danh mục' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "updateCategory", null);
__decorate([
    (0, common_1.Delete)('categories/:id'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'manage'),
    (0, swagger_1.ApiOperation)({ summary: 'Xóa danh mục (chỉ khi không còn bài viết)' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "deleteCategory", null);
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách bài viết tri thức' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [knowledge_dto_1.ArticleFilterDto, Object]),
    __metadata("design:returntype", Promise)
], KnowledgeController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'write'),
    (0, swagger_1.ApiOperation)({ summary: 'Tạo bài viết mới (lưu nháp)' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [knowledge_dto_1.CreateArticleDto, Object]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('suggest'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Gợi ý bài viết theo từ khoá' }),
    __param(0, (0, common_1.Query)('q')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "suggest", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Xem chi tiết bài viết' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'write'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật bài viết' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, knowledge_dto_1.UpdateArticleDto, Object]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/transition'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'write'),
    (0, swagger_1.ApiOperation)({ summary: 'Chuyển trạng thái bài viết (DRAFT → REVIEW → PUBLISHED → ARCHIVED)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, knowledge_dto_1.TransitionArticleDto, Object]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "transition", null);
__decorate([
    (0, common_1.Get)(':id/versions'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Xem lịch sử phiên bản bài viết' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "getVersions", null);
__decorate([
    (0, common_1.Post)(':id/feedback'),
    (0, require_permission_decorator_1.RequirePermission)('knowledge', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Đánh giá bài viết (hữu ích / không hữu ích)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, knowledge_dto_1.FeedbackDto, Object]),
    __metadata("design:returntype", void 0)
], KnowledgeController.prototype, "feedback", null);
exports.KnowledgeController = KnowledgeController = __decorate([
    (0, swagger_1.ApiTags)('Knowledge'),
    (0, common_1.Controller)('knowledge'),
    __metadata("design:paramtypes", [knowledge_service_1.KnowledgeService])
], KnowledgeController);
//# sourceMappingURL=knowledge.controller.js.map