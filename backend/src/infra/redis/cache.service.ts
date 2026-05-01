import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * CacheService — wrapper Redis với fallback in-memory
 * Khi Redis không khả dụng (chưa cài / chưa chạy), tự động dùng Map nội bộ
 * để app vẫn hoạt động bình thường trong môi trường dev
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private redis: Redis | null = null;
  private isRedisReady = false;

  /** Fallback in-memory store { key -> { value, expiresAt } } */
  private readonly memStore = new Map<string, { value: string; expiresAt: number }>();

  constructor(private readonly config: ConfigService) {
    const redisUrl = this.config.get<string>('REDIS_URL', 'redis://localhost:6379');

    try {
      this.redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        retryStrategy: (times) => {
          // Sau 3 lan thu, bo qua Redis va dung fallback
          if (times > 3) return null;
          return Math.min(times * 200, 1000);
        },
        lazyConnect: true,
        connectTimeout: 3000,
      });

      this.redis.on('ready', () => {
        this.isRedisReady = true;
        this.logger.log('Kết nối Redis thành công');
      });

      this.redis.on('error', (err: NodeJS.ErrnoException) => {
        if (this.isRedisReady) {
          this.logger.warn(`Redis mất kết nối: ${err.message}`);
        }
        this.isRedisReady = false;
      });

      this.redis.on('close', () => {
        this.isRedisReady = false;
      });

      // Thử kết nối không throw nếu thất bại
      void this.redis.connect().catch(() => {
        this.logger.warn('Redis không khả dụng — dùng in-memory cache (phù hợp cho dev)');
      });
    } catch {
      this.logger.warn('Không thể khởi tạo Redis — dùng in-memory cache');
      this.redis = null;
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        // Bỏ qua lỗi khi tắt
      }
    }
  }

  // ─── Helpers in-memory ───────────────────────────────────────────

  private memGet(key: string): string | null {
    const entry = this.memStore.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memStore.delete(key);
      return null;
    }
    return entry.value;
  }

  private memSet(key: string, value: string, ttlSeconds: number): void {
    this.memStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  private memDel(key: string): void {
    this.memStore.delete(key);
  }

  private memDelByPattern(pattern: string): void {
    // Chuyển glob pattern thành regex đơn giản
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    for (const key of this.memStore.keys()) {
      if (regex.test(key)) this.memStore.delete(key);
    }
  }

  // ─── Public API ───────────────────────────────────────────────────

  /**
   * Lấy giá trị từ cache, trả về null nếu không tìm thấy
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      if (this.isRedisReady && this.redis) {
        const value = await this.redis.get(key);
        if (!value) return null;
        return JSON.parse(value) as T;
      }
    } catch {
      // Redis thất bại -> fallback
    }

    const value = this.memGet(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }

  /**
   * Lưu giá trị vào cache với TTL (giây)
   */
  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const serialized = JSON.stringify(value);
    try {
      if (this.isRedisReady && this.redis) {
        await this.redis.setex(key, ttlSeconds, serialized);
        return;
      }
    } catch {
      // Redis thất bại -> fallback
    }
    this.memSet(key, serialized, ttlSeconds);
  }

  /**
   * Xóa một key khỏi cache
   */
  async del(key: string): Promise<void> {
    try {
      if (this.isRedisReady && this.redis) {
        await this.redis.del(key);
        return;
      }
    } catch {
      // Redis thất bại -> fallback
    }
    this.memDel(key);
  }

  /**
   * Xóa nhiều key theo pattern (dùng khi invalidate nhóm cache)
   */
  async delByPattern(pattern: string): Promise<void> {
    try {
      if (this.isRedisReady && this.redis) {
        const keys = await this.redis.keys(pattern);
        if (keys.length > 0) await this.redis.del(...keys);
        return;
      }
    } catch {
      // Redis thất bại -> fallback
    }
    this.memDelByPattern(pattern);
  }

  /**
   * Kiểm tra key có tồn tại trong cache không
   */
  async exists(key: string): Promise<boolean> {
    try {
      if (this.isRedisReady && this.redis) {
        const count = await this.redis.exists(key);
        return count > 0;
      }
    } catch {
      // Redis thất bại -> fallback
    }
    return this.memGet(key) !== null;
  }
}
