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
exports.AuditLogController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const audit_log_service_1 = require("./audit-log.service");
const audit_log_filter_dto_1 = require("./dto/audit-log-filter.dto");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
let AuditLogController = class AuditLogController {
    constructor(auditLogService) {
        this.auditLogService = auditLogService;
    }
    findAll(filter) {
        return this.auditLogService.findAll(filter);
    }
    async export(filter, res) {
        const timestamp = new Date().toISOString().slice(0, 10);
        const fmt = filter.format ?? 'csv';
        if (fmt === 'xlsx') {
            const buffer = await this.auditLogService.exportXlsx(filter);
            res.set({
                'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition': `attachment; filename="audit-log-${timestamp}.xlsx"`,
                'Content-Length': buffer.length,
            });
            return new common_1.StreamableFile(buffer);
        }
        const csv = await this.auditLogService.exportCsv(filter);
        const buffer = Buffer.from('\uFEFF' + csv, 'utf-8');
        res.set({
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="audit-log-${timestamp}.csv"`,
            'Content-Length': buffer.length,
        });
        return new common_1.StreamableFile(buffer);
    }
};
exports.AuditLogController = AuditLogController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('audit', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Tra cứu lịch sử thay đổi toàn hệ thống' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [audit_log_filter_dto_1.AuditLogFilterDto]),
    __metadata("design:returntype", void 0)
], AuditLogController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('export'),
    (0, require_permission_decorator_1.RequirePermission)('audit', 'export'),
    (0, swagger_1.ApiOperation)({ summary: 'Xuất audit log ra CSV hoặc Excel' }),
    (0, swagger_1.ApiQuery)({ name: 'format', enum: ['csv', 'xlsx'], required: false }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [audit_log_filter_dto_1.AuditLogFilterDto, Object]),
    __metadata("design:returntype", Promise)
], AuditLogController.prototype, "export", null);
exports.AuditLogController = AuditLogController = __decorate([
    (0, swagger_1.ApiTags)('Audit Log'),
    (0, common_1.Controller)('audit-logs'),
    __metadata("design:paramtypes", [audit_log_service_1.AuditLogService])
], AuditLogController);
//# sourceMappingURL=audit-log.controller.js.map