import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import type { SlaRule } from '@prisma/client';

/**
 * SlaDomainService — tinh toan va quan ly SLA theo rule doc tu DB
 * Khong hardcode bat ky nguong nao trong code
 */
@Injectable()
export class SlaDomainService {
  private readonly logger = new Logger(SlaDomainService.name);
  private readonly CACHE_TTL = 600;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /**
   * Lay SLA rule theo priority, co cache
   */
  async getRuleByPriority(entityType: string, priorityCode: string): Promise<SlaRule> {
    const cacheKey = `sla_rule:${entityType}:${priorityCode}`;
    const cached = await this.cache.get<SlaRule>(cacheKey);
    if (cached) return cached;

    const rule = await this.prisma.slaRule.findFirst({
      where: { entityType, priorityCode, isActive: true },
    });

    if (!rule) {
      throw new NotFoundException(
        `Không tìm thấy quy tắc SLA cho ${entityType}:${priorityCode}`,
      );
    }

    await this.cache.set(cacheKey, rule, this.CACHE_TTL);
    return rule;
  }

  /**
   * Tinh thoi diem het han SLA (response va resolution)
   */
  async calculateDueDates(
    entityType: string,
    priorityCode: string,
    from: Date,
  ): Promise<{ responseDue: Date; resolutionDue: Date }> {
    const rule = await this.getRuleByPriority(entityType, priorityCode);

    if (rule.businessHoursOnly) {
      return {
        responseDue: this.addWorkingMinutes(from, rule.responseMinutes, rule),
        resolutionDue: this.addWorkingMinutes(from, rule.resolutionMinutes, rule),
      };
    }

    return {
      responseDue: new Date(from.getTime() + rule.responseMinutes * 60_000),
      resolutionDue: new Date(from.getTime() + rule.resolutionMinutes * 60_000),
    };
  }

  /**
   * Tinh thoi diem canh bao SLA (dua tren warningThresholdPct)
   */
  async calculateWarningTime(entityType: string, priorityCode: string, slaResolutionDue: Date): Promise<Date> {
    const rule = await this.getRuleByPriority(entityType, priorityCode);
    const totalMs = rule.resolutionMinutes * 60_000;
    const warningMs = totalMs * (rule.warningThresholdPct / 100);
    return new Date(slaResolutionDue.getTime() - (totalMs - warningMs));
  }

  /**
   * Cong them gio lam viec (bo qua ngoai gio va cuoi tuan)
   * workDays: "1,2,3,4,5" = Thu 2-6 (0=CN, 1=T2, ..., 6=T7)
   */
  private addWorkingMinutes(from: Date, minutes: number, rule: SlaRule): Date {
    const workStart = rule.workStartHour; // 8
    const workEnd = rule.workEndHour;     // 17
    const workDays = rule.workDays.split(',').map(Number); // [1,2,3,4,5]

    let current = new Date(from);
    let remaining = minutes;

    // Dam bao diem bat dau la trong gio lam viec
    if (!this.isWorkingTime(current, workStart, workEnd, workDays)) {
      current = this.nextWorkingMinute(current, workStart, workEnd, workDays);
    }

    while (remaining > 0) {
      const endOfDay = new Date(current);
      endOfDay.setHours(workEnd, 0, 0, 0);

      const minutesUntilEOD = Math.max(
        0,
        Math.floor((endOfDay.getTime() - current.getTime()) / 60_000),
      );

      if (remaining <= minutesUntilEOD) {
        current = new Date(current.getTime() + remaining * 60_000);
        remaining = 0;
      } else {
        remaining -= minutesUntilEOD;
        current = this.nextWorkingMinute(
          new Date(endOfDay.getTime() + 60_000),
          workStart,
          workEnd,
          workDays,
        );
      }
    }

    return current;
  }

  private isWorkingTime(date: Date, workStart: number, workEnd: number, workDays: number[]): boolean {
    const day = date.getDay();
    const hour = date.getHours();
    return workDays.includes(day) && hour >= workStart && hour < workEnd;
  }

  private nextWorkingMinute(from: Date, workStart: number, workEnd: number, workDays: number[]): Date {
    let current = new Date(from);
    current.setSeconds(0, 0);

    for (let i = 0; i < 14 * 24 * 60; i++) {
      if (this.isWorkingTime(current, workStart, workEnd, workDays)) {
        return current;
      }
      current = new Date(current.getTime() + 60_000);
    }

    return current;
  }

  /**
   * Xoa cache khi admin cap nhat SLA rule
   */
  async invalidateCache(entityType: string, priorityCode: string): Promise<void> {
    await this.cache.del(`sla_rule:${entityType}:${priorityCode}`);
  }
}
