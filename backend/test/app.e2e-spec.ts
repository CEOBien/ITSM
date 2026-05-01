import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Cau hinh giong main.ts
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health — phai tra ve 200', () => {
    return request(app.getHttpServer()).get('/api/health').expect(200);
  });

  it('GET /api/unknown — phai tra ve 404', () => {
    return request(app.getHttpServer()).get('/api/unknown-route-xyz').expect(404);
  });

  it('GET /api/incidents — phai tra ve 401 khi chua dang nhap', () => {
    return request(app.getHttpServer()).get('/api/incidents').expect(401);
  });
});
