import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

// Infrastructure
import { PrismaModule } from './infra/prisma/prisma.module';
import { CacheModule } from './infra/redis/cache.module';
import { MailModule } from './infra/mail/mail.module';
import { QueueModule } from './infra/queue/queue.module';
import { WebSocketModule } from './infra/websocket/websocket.module';

// Domain
import { SystemConfigModule } from './domain/config/system-config.module';

// Common
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

// Application Modules
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { OrgModule } from './modules/org/org.module';
import { IncidentModule } from './modules/incident/incident.module';
import { ChangeModule } from './modules/change/change.module';
import { SlaModule } from './modules/sla/sla.module';
import { NotificationModule } from './modules/notification/notification.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AdminModule } from './modules/admin/admin.module';
import { AssignmentGroupModule } from './modules/assignment-group/assignment-group.module';
import { MonitorModule } from './modules/monitor/monitor.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { KnowledgeModule } from './modules/knowledge/knowledge.module';

@Module({
  imports: [
    // Config env variables
    ConfigModule.forRoot({ isGlobal: true }),

    // Event-driven
    EventEmitterModule.forRoot({ wildcard: true, delimiter: '.' }),

    // Infrastructure (Global)
    PrismaModule,
    CacheModule,
    MailModule,
    QueueModule,
    WebSocketModule,
    SystemConfigModule,

    // Application Modules
    AuthModule,
    UserModule,
    OrgModule,
    IncidentModule,
    ChangeModule,
    SlaModule,
    NotificationModule,
    DashboardModule,
    AdminModule,
    AssignmentGroupModule,
    MonitorModule,
    AuditLogModule,
    KnowledgeModule,
  ],
  providers: [
    // Global Exception Handler
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    // Global Response Transformer
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    // Global JWT Auth Guard (bypass voi @Public())
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
