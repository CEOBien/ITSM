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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonitorController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const monitor_service_1 = require("./monitor.service");
const require_permission_decorator_1 = require("../../common/decorators/require-permission.decorator");
let MonitorController = class MonitorController {
    constructor(service) {
        this.service = service;
    }
    getMetrics() {
        return this.service.getMetrics();
    }
};
exports.MonitorController = MonitorController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permission_decorator_1.RequirePermission)('config', 'rbac'),
    (0, swagger_1.ApiOperation)({ summary: 'Lấy thông số giám sát hệ thống' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MonitorController.prototype, "getMetrics", null);
exports.MonitorController = MonitorController = __decorate([
    (0, swagger_1.ApiTags)('Monitor'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('monitor'),
    __metadata("design:paramtypes", [monitor_service_1.MonitorService])
], MonitorController);
//# sourceMappingURL=monitor.controller.js.map