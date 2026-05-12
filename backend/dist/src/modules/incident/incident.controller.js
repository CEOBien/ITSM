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
var IncidentController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IncidentController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = require("multer");
const path_1 = require("path");
const fs_1 = require("fs");
const crypto_1 = require("crypto");
const fs_2 = require("fs");
const incident_service_1 = require("./incident.service");
const incident_dto_1 = require("./dto/incident.dto");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain', 'text/csv',
    'application/zip', 'application/x-zip-compressed',
]);
const INCIDENT_MULTER_OPTIONS = {
    storage: (0, multer_1.diskStorage)({
        destination: (req, _file, cb) => {
            const incidentId = req.params['id'];
            if (!incidentId) {
                cb(new Error('Thiếu id incident'), '');
                return;
            }
            const dir = `${process.cwd()}/uploads/incidents/${incidentId}`;
            (0, fs_1.mkdirSync)(dir, { recursive: true });
            cb(null, dir);
        },
        filename: (_req, file, cb) => {
            const ext = (0, path_1.extname)(file.originalname);
            cb(null, `${(0, crypto_1.randomUUID)()}${ext}`);
        },
    }),
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new common_1.BadRequestException(`Loại file không được hỗ trợ: ${file.mimetype}`), false);
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 },
};
let IncidentController = IncidentController_1 = class IncidentController {
    constructor(incidentService) {
        this.incidentService = incidentService;
    }
    findAll(filters, user) {
        return this.incidentService.findAll(filters, user.id);
    }
    create(dto, user) {
        return this.incidentService.create(dto, user.id);
    }
    findOne(id, user) {
        return this.incidentService.findOne(id, user.id);
    }
    getAvailableActions(id, user) {
        return this.incidentService.getAvailableActionsForUser(id, user.id);
    }
    update(id, dto, user) {
        return this.incidentService.update(id, dto, user.id);
    }
    assign(id, dto, user) {
        return this.incidentService.assign(id, dto, user.id);
    }
    take(id, dto, user) {
        return this.incidentService.take(id, dto, user.id);
    }
    transferGroup(id, dto, user) {
        return this.incidentService.transferGroup(id, dto, user.id);
    }
    transition(id, dto, user) {
        return this.incidentService.transition(id, dto, user.id);
    }
    resolve(id, dto, user) {
        return this.incidentService.resolve(id, dto, user.id);
    }
    addComment(id, dto, user) {
        return this.incidentService.addComment(id, dto, user.id);
    }
    getAuditLog(id, user) {
        return this.incidentService.getAuditLog(id, user.id);
    }
    async uploadAttachment(id, file, user) {
        if (!file)
            throw new common_1.BadRequestException('Vui lòng chọn file để tải lên');
        return this.incidentService.uploadAttachment(id, file, user.id);
    }
    async deleteAttachment(id, attachmentId, user) {
        await this.incidentService.deleteAttachment(id, attachmentId, user.id);
        return { deleted: true };
    }
    async downloadAttachment(id, attachmentId, user) {
        const { absolutePath, fileName, mimeType } = await this.incidentService.getAttachmentFile(id, attachmentId, user.id);
        const stream = (0, fs_2.createReadStream)(absolutePath);
        const disposition = IncidentController_1.buildAttachmentContentDisposition(fileName);
        return new common_1.StreamableFile(stream, {
            type: mimeType || 'application/octet-stream',
            disposition,
        });
    }
    static buildAttachmentContentDisposition(fileName) {
        const asciiFallback = fileName.replace(/[^\x20-\x7E]/g, '_') || 'download';
        const encoded = encodeURIComponent(fileName);
        return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
    }
};
exports.IncidentController = IncidentController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách sự cố (có bộ lọc và phân trang)' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [incident_dto_1.IncidentFilterDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'create'),
    (0, swagger_1.ApiOperation)({ summary: 'Tạo sự cố mới' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [incident_dto_1.CreateIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy chi tiết sự cố' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)(':id/available-actions'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy danh sách hành động khả dụng tại trạng thái hiện tại — dùng để render nút trên UI' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "getAvailableActions", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'update'),
    (0, swagger_1.ApiOperation)({ summary: 'Cập nhật thông tin sự cố' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.UpdateIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "update", null);
__decorate([
    (0, common_1.Patch)(':id/assign'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'assign'),
    (0, swagger_1.ApiOperation)({ summary: 'Phân công sự cố cho nhóm/người xử lý' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.AssignIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "assign", null);
__decorate([
    (0, common_1.Post)(':id/take'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'update'),
    (0, swagger_1.ApiOperation)({ summary: 'Cán bộ tiếp nhận xử lý — tự phân công cho mình, chuyển IN_PROGRESS' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.TakeIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "take", null);
__decorate([
    (0, common_1.Post)(':id/transfer'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'update'),
    (0, swagger_1.ApiOperation)({ summary: 'Chuyển nhóm xử lý sang nhóm khác' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.TransferGroupDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "transferGroup", null);
__decorate([
    (0, common_1.Post)(':id/transition'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'update'),
    (0, swagger_1.ApiOperation)({ summary: 'Chuyển trạng thái sự cố (dựa trên cấu hình workflow)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.TransitionIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "transition", null);
__decorate([
    (0, common_1.Post)(':id/resolve'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'resolve'),
    (0, swagger_1.ApiOperation)({ summary: 'Đánh dấu sự cố đã giải quyết' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.ResolveIncidentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "resolve", null);
__decorate([
    (0, common_1.Post)(':id/comments'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'comment'),
    (0, swagger_1.ApiOperation)({ summary: 'Thêm bình luận vào sự cố' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, incident_dto_1.AddCommentDto, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "addComment", null);
__decorate([
    (0, common_1.Get)(':id/audit'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Xem lịch sử thay đổi của sự cố' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IncidentController.prototype, "getAuditLog", null);
__decorate([
    (0, common_1.Post)(':id/attachments'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'comment'),
    (0, swagger_1.ApiOperation)({ summary: 'Tải lên file đính kèm cho sự cố' }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', INCIDENT_MULTER_OPTIONS)),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], IncidentController.prototype, "uploadAttachment", null);
__decorate([
    (0, common_1.Delete)(':id/attachments/:attachmentId'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'comment'),
    (0, swagger_1.ApiOperation)({ summary: 'Xóa file đính kèm của sự cố' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('attachmentId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], IncidentController.prototype, "deleteAttachment", null);
__decorate([
    (0, common_1.Get)(':id/attachments/:attachmentId'),
    (0, require_permission_decorator_1.RequirePermission)('incident', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Tải xuống file đính kèm' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('attachmentId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], IncidentController.prototype, "downloadAttachment", null);
exports.IncidentController = IncidentController = IncidentController_1 = __decorate([
    (0, swagger_1.ApiTags)('Incidents'),
    (0, common_1.Controller)('incidents'),
    __metadata("design:paramtypes", [incident_service_1.IncidentService])
], IncidentController);
//# sourceMappingURL=incident.controller.js.map