import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { PermissionService } from './domain/permission/permission.service';
import { PermissionGuard } from './common/guards/permission.guard';

/**
 * Bắt lỗi Redis/Bull dưới dạng uncaughtException — không cho crash process.
 * MaxRetriesPerRequestError từ ioredis/bull là exception đồng bộ (không phải rejected promise).
 * Phù hợp cho môi trường dev chưa có Redis chạy.
 */
process.on('uncaughtException', (err) => {
  const name = err.constructor?.name ?? '';
  const msg = err.message ?? '';
  if (
    name === 'MaxRetriesPerRequestError' ||
    msg.includes('MaxRetriesPerRequest') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('connect ECONNREFUSED')
  ) {
    console.warn('[Bull/Redis] Redis chưa khởi động — bỏ qua lỗi (môi trường dev không có Redis)');
  } else {
    // Lỗi thật sự: vẫn log và exit
    console.error('[UncaughtException]', err);
    process.exit(1);
  }
});

process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.message : String(reason);
  if (msg.includes('MaxRetriesPerRequest') || msg.includes('ECONNREFUSED')) {
    console.warn('[Bull/Redis] Lỗi Redis (bỏ qua trong dev):', msg);
  } else {
    console.error('[UnhandledRejection]', reason);
  }
});

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS
  app.enableCors({
    origin: process.env['FRONTEND_URL'] ?? 'http://localhost:3000',
    credentials: true,
  });

  // Prefix API
  app.setGlobalPrefix('api');

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Permission Guard (can reflector + permissionService)
  const reflector = app.get(Reflector);
  const permissionService = app.get(PermissionService);
  app.useGlobalGuards(new PermissionGuard(reflector, permissionService));

  // Swagger API Docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Mini ITSM API')
    .setDescription('Incident Management & Change Management System')
    .setVersion('2.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env['PORT'] ?? 4000;
  await app.listen(port);

  console.log(`🚀 ITSM API đang chạy: http://localhost:${port}/api`);
  console.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
}

void bootstrap();
