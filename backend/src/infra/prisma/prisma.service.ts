import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

/**
 * PrismaService — singleton quan ly ket noi DB
 * Prisma v7: dung driver adapter (PrismaPg) thay vi url trong schema.prisma
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;

  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);

    super({ adapter });

    // Giu tham chieu de dong pool khi shutdown
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (this as any)._pool = pool;
    this.pool = pool;
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Kết nối database thành công');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await this.pool.end();
    this.logger.log('Ngắt kết nối database');
  }
}
