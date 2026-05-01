"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const event_emitter_1 = require("@nestjs/event-emitter");
const core_1 = require("@nestjs/core");
const prisma_module_1 = require("./infra/prisma/prisma.module");
const cache_module_1 = require("./infra/redis/cache.module");
const mail_module_1 = require("./infra/mail/mail.module");
const queue_module_1 = require("./infra/queue/queue.module");
const websocket_module_1 = require("./infra/websocket/websocket.module");
const system_config_module_1 = require("./domain/config/system-config.module");
const global_exception_filter_1 = require("./common/filters/global-exception.filter");
const response_interceptor_1 = require("./common/interceptors/response.interceptor");
const jwt_auth_guard_1 = require("./common/guards/jwt-auth.guard");
const auth_module_1 = require("./modules/auth/auth.module");
const user_module_1 = require("./modules/user/user.module");
const org_module_1 = require("./modules/org/org.module");
const incident_module_1 = require("./modules/incident/incident.module");
const change_module_1 = require("./modules/change/change.module");
const sla_module_1 = require("./modules/sla/sla.module");
const notification_module_1 = require("./modules/notification/notification.module");
const dashboard_module_1 = require("./modules/dashboard/dashboard.module");
const admin_module_1 = require("./modules/admin/admin.module");
const assignment_group_module_1 = require("./modules/assignment-group/assignment-group.module");
const monitor_module_1 = require("./modules/monitor/monitor.module");
const audit_log_module_1 = require("./modules/audit-log/audit-log.module");
const knowledge_module_1 = require("./modules/knowledge/knowledge.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            event_emitter_1.EventEmitterModule.forRoot({ wildcard: true, delimiter: '.' }),
            prisma_module_1.PrismaModule,
            cache_module_1.CacheModule,
            mail_module_1.MailModule,
            queue_module_1.QueueModule,
            websocket_module_1.WebSocketModule,
            system_config_module_1.SystemConfigModule,
            auth_module_1.AuthModule,
            user_module_1.UserModule,
            org_module_1.OrgModule,
            incident_module_1.IncidentModule,
            change_module_1.ChangeModule,
            sla_module_1.SlaModule,
            notification_module_1.NotificationModule,
            dashboard_module_1.DashboardModule,
            admin_module_1.AdminModule,
            assignment_group_module_1.AssignmentGroupModule,
            monitor_module_1.MonitorModule,
            audit_log_module_1.AuditLogModule,
            knowledge_module_1.KnowledgeModule,
        ],
        providers: [
            {
                provide: core_1.APP_FILTER,
                useClass: global_exception_filter_1.GlobalExceptionFilter,
            },
            {
                provide: core_1.APP_INTERCEPTOR,
                useClass: response_interceptor_1.ResponseInterceptor,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: jwt_auth_guard_1.JwtAuthGuard,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map