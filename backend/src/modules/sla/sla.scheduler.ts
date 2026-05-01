import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { SlaProcessor } from './sla.processor';

/**
 * SlaScheduler — chạy SLA check định kỳ bằng setInterval (không cần Redis/Bull)
 * Khởi động ngay khi module init và lặp theo interval lấy từ SystemConfig
 */
@Injectable()
export class SlaScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SlaScheduler.name);
  private intervalHandle: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly slaProcessor: SlaProcessor,
    private readonly systemConfig: SystemConfigService,
  ) {}

  async onModuleInit() {
    const intervalMinutes = await this.systemConfig.getNumber(
      'SLA_CHECK_INTERVAL_MINUTES',
      5,
    );
    const intervalMs = intervalMinutes * 60_000;

    // Chạy lần đầu ngay sau khi khởi động (delay nhỏ để DB ready)
    setTimeout(() => void this.runCheck(), 5_000);

    this.intervalHandle = setInterval(() => void this.runCheck(), intervalMs);
    this.logger.log(`SLA scheduler khởi động, kiểm tra mỗi ${intervalMinutes} phút`);
  }

  onModuleDestroy() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  private async runCheck() {
    try {
      await this.slaProcessor.handleSlaCheck();
    } catch (err) {
      this.logger.error('Lỗi khi chạy SLA check:', err);
    }
  }
}
