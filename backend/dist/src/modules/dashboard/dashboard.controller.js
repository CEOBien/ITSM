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
exports.DashboardController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const dashboard_service_1 = require("./dashboard.service");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
let DashboardController = class DashboardController {
    constructor(dashboardService) {
        this.dashboardService = dashboardService;
    }
    getSummary() {
        return this.dashboardService.getSummary();
    }
    getSlaReport(from, to) {
        const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 3_600_000);
        const toDate = to ? new Date(to) : new Date();
        return this.dashboardService.getSlaReport(fromDate, toDate);
    }
    getMttr(from, to) {
        const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 3_600_000);
        const toDate = to ? new Date(to) : new Date();
        return this.dashboardService.getMttr(fromDate, toDate);
    }
    getIncidentTrend(from, to) {
        const toDate = to ? new Date(to) : new Date();
        const fromDate = from ? new Date(from) : new Date(Date.now() - 14 * 24 * 3_600_000);
        return this.dashboardService.getIncidentTrend(fromDate, toDate);
    }
    getIncidentByPriority() {
        return this.dashboardService.getIncidentByPriority();
    }
    getIncidentByStatus(from, to) {
        const fromDate = from ? new Date(from) : undefined;
        const toDate = to ? new Date(to) : undefined;
        return this.dashboardService.getIncidentByStatus(fromDate, toDate);
    }
    getChangeByStatus(from, to) {
        const fromDate = from ? new Date(from) : undefined;
        const toDate = to ? new Date(to) : undefined;
        return this.dashboardService.getChangeByStatus(fromDate, toDate);
    }
};
exports.DashboardController = DashboardController;
__decorate([
    (0, common_1.Get)('summary'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Tổng hợp: ticket mở, vi phạm SLA, CR đang chờ' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getSummary", null);
__decorate([
    (0, common_1.Get)('sla-report'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Báo cáo tỷ lệ tuân thủ SLA theo độ ưu tiên' }),
    (0, swagger_1.ApiQuery)({ name: 'from', required: false, example: '2026-01-01' }),
    (0, swagger_1.ApiQuery)({ name: 'to', required: false, example: '2026-12-31' }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getSlaReport", null);
__decorate([
    (0, common_1.Get)('mttr'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'MTTR (Mean Time to Resolve) theo độ ưu tiên — đơn vị phút' }),
    (0, swagger_1.ApiQuery)({ name: 'from', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'to', required: false }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getMttr", null);
__decorate([
    (0, common_1.Get)('incident-trend'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Xu hướng số lượng sự cố theo ngày' }),
    (0, swagger_1.ApiQuery)({ name: 'from', required: false, example: '2026-01-01' }),
    (0, swagger_1.ApiQuery)({ name: 'to', required: false, example: '2026-12-31' }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getIncidentTrend", null);
__decorate([
    (0, common_1.Get)('incident-by-priority'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Phân bổ sự cố đang mở theo độ ưu tiên' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getIncidentByPriority", null);
__decorate([
    (0, common_1.Get)('incident-by-status'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Phân bổ sự cố theo trạng thái' }),
    (0, swagger_1.ApiQuery)({ name: 'from', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'to', required: false }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getIncidentByStatus", null);
__decorate([
    (0, common_1.Get)('change-by-status'),
    (0, require_permission_decorator_1.RequirePermission)('dashboard', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Phân bổ yêu cầu thay đổi theo trạng thái' }),
    (0, swagger_1.ApiQuery)({ name: 'from', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'to', required: false }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "getChangeByStatus", null);
exports.DashboardController = DashboardController = __decorate([
    (0, swagger_1.ApiTags)('Dashboard'),
    (0, common_1.Controller)('dashboard'),
    __metadata("design:paramtypes", [dashboard_service_1.DashboardService])
], DashboardController);
//# sourceMappingURL=dashboard.controller.js.map