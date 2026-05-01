import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { QUEUE_NAMES } from './queue.constants';

/**
 * Phân tích Redis URL thành host/port để truyền vào Bull dưới dạng object.
 * Bull sử dụng ioredis, cần maxRetriesPerRequest: null để không crash
 * khi Redis chưa khởi động (phù hợp môi trường dev không có Docker).
 */
function parseRedisUrl(url: string): {
  host: string;
  port: number;
  password?: string;
  db?: number;
} {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname || 'localhost',
      port: parsed.port ? parseInt(parsed.port, 10) : 6379,
      password: parsed.password || undefined,
      db: parsed.pathname ? parseInt(parsed.pathname.slice(1), 10) || 0 : 0,
    };
  } catch {
    return { host: 'localhost', port: 6379 };
  }
}

/**
 * QueueModule — setup Bull queues với Redis
 * - maxRetriesPerRequest: null → không throw MaxRetriesPerRequestError
 * - enableReadyCheck: false → không chờ Redis ready trước khi chạy
 * - lazyConnect: false → kết nối ngay nhưng không crash nếu thất bại
 */
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL', 'redis://localhost:6379');
        const redisOpts = parseRedisUrl(redisUrl);

        return {
          redis: {
            ...redisOpts,
            // Hai option này ngăn Bull crash khi Redis chưa chạy
            maxRetriesPerRequest: null,
            enableReadyCheck: false,
            retryStrategy: (times: number) => Math.min(times * 500, 10_000),
          },
          defaultJobOptions: {
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: 100,
            removeOnFail: 200,
          },
        };
      },
      inject: [ConfigService],
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.SLA_CHECK },
      { name: QUEUE_NAMES.EMAIL },
      { name: QUEUE_NAMES.NOTIFICATION },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}
