"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangeModule = void 0;
const common_1 = require("@nestjs/common");
const change_service_1 = require("./change.service");
const change_controller_1 = require("./change.controller");
const workflow_module_1 = require("../../domain/workflow/workflow.module");
const approval_module_1 = require("../../domain/approval/approval.module");
const permission_module_1 = require("../../domain/permission/permission.module");
let ChangeModule = class ChangeModule {
};
exports.ChangeModule = ChangeModule;
exports.ChangeModule = ChangeModule = __decorate([
    (0, common_1.Module)({
        imports: [workflow_module_1.WorkflowModule, approval_module_1.ApprovalModule, permission_module_1.PermissionModule],
        controllers: [change_controller_1.ChangeController],
        providers: [change_service_1.ChangeService],
        exports: [change_service_1.ChangeService],
    })
], ChangeModule);
//# sourceMappingURL=change.module.js.map