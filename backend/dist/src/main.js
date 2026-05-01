"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
const permission_service_1 = require("./domain/permission/permission.service");
const permission_guard_1 = require("./common/guards/permission.guard");
process.on('uncaughtException', (err) => {
    const name = err.constructor?.name ?? '';
    const msg = err.message ?? '';
    if (name === 'MaxRetriesPerRequestError' ||
        msg.includes('MaxRetriesPerRequest') ||
        msg.includes('ECONNREFUSED') ||
        msg.includes('connect ECONNREFUSED')) {
        console.warn('[Bull/Redis] Redis chưa khởi động — bỏ qua lỗi (môi trường dev không có Redis)');
    }
    else {
        console.error('[UncaughtException]', err);
        process.exit(1);
    }
});
process.on('unhandledRejection', (reason) => {
    const msg = reason instanceof Error ? reason.message : String(reason);
    if (msg.includes('MaxRetriesPerRequest') || msg.includes('ECONNREFUSED')) {
        console.warn('[Bull/Redis] Lỗi Redis (bỏ qua trong dev):', msg);
    }
    else {
        console.error('[UnhandledRejection]', reason);
    }
});
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.enableCors({
        origin: process.env['FRONTEND_URL'] ?? 'http://localhost:3000',
        credentials: true,
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    const reflector = app.get(core_1.Reflector);
    const permissionService = app.get(permission_service_1.PermissionService);
    app.useGlobalGuards(new permission_guard_1.PermissionGuard(reflector, permissionService));
    const swaggerConfig = new swagger_1.DocumentBuilder()
        .setTitle('Mini ITSM API')
        .setDescription('Incident Management & Change Management System')
        .setVersion('2.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
    swagger_1.SwaggerModule.setup('api/docs', app, document, {
        swaggerOptions: { persistAuthorization: true },
    });
    const port = process.env['PORT'] ?? 4000;
    await app.listen(port);
    console.log(`🚀 ITSM API đang chạy: http://localhost:${port}/api`);
    console.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
}
void bootstrap();
//# sourceMappingURL=main.js.map