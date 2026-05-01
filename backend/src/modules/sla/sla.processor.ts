import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { SystemConfigService } from '../../domain/config/system-config.service';

/**
 * SlaProcessor — kiểm tra SLA vi phạm và tự động xử lý
 * Được SlaScheduler gọi định kỳ (không dùng Bull/Redis)
 */
@Injectable()
export class SlaProcessor {
  private readonly logger = new Logger(SlaProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly systemConfig: SystemConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async handleSlaCheck() {
    this.logger.debug('Bắt đầu kiểm tra SLA...');
    await this.checkWarnings();
    await this.checkBreaches();
    await this.autoCloseResolved();
    this.logger.debug('Hoàn thành kiểm tra SLA');
  }

  /**
   * Kiểm tra ticket sắp vi phạm SLA và gửi cảnh báo
   */
  private async checkWarnings() {
    const warningWindow = new Date(Date.now() + 30 * 60_000);

    const atRisk = await this.prisma.incident.findMany({
      where: {
        status: { notIn: ['RESOLVED', 'CLOSED'] },
        slaResolutionDue: { lte: warningWindow, gt: new Date() },
        slaWarningAckAt: null,
      },
      select: {
        id: true, ticketNo: true, title: true,
        assignedUserId: true, assignedGroupId: true,
        slaResolutionDue: true, priorityCode: true,
      },
    });

    for (const incident of atRisk) {
      const minutesRemaining = incident.slaResolutionDue
        ? Math.floor((incident.slaResolutionDue.getTime() - Date.now()) / 60_000)
        : 0;

      this.eventEmitter.emit('incident.sla.warning', {
        incidentId: incident.id,
        ticketNo: incident.ticketNo,
        title: incident.title,
        minutesRemaining,
        assignedUserId: incident.assignedUserId,
        assignedGroupId: incident.assignedGroupId,
      });

      await this.prisma.incident.update({
        where: { id: incident.id },
        data: { slaWarningAckAt: new Date() },
      });
    }

    if (atRisk.length > 0) {
      this.logger.warn(`${atRisk.length} ticket sắp vi phạm SLA`);
    }
  }

  /**
   * Kiểm tra ticket đã vi phạm SLA và tự động leo thang
   */
  private async checkBreaches() {
    const breached = await this.prisma.incident.findMany({
      where: {
        status: { notIn: ['RESOLVED', 'CLOSED'] },
        slaResolutionDue: { lt: new Date() },
        slaBreachedAt: null,
      },
      select: {
        id: true, ticketNo: true, title: true,
        assignedUserId: true, assignedGroupId: true, status: true,
      },
    });

    for (const incident of breached) {
      this.eventEmitter.emit('incident.sla.breached', {
        incidentId: incident.id,
        ticketNo: incident.ticketNo,
        title: incident.title,
        assignedGroupId: incident.assignedGroupId,
      });

      await this.prisma.$transaction(async (tx) => {
        await tx.incident.update({
          where: { id: incident.id },
          data: {
            slaBreachedAt: new Date(),
            status: incident.status === 'NEW' || incident.status === 'IN_PROGRESS'
              ? 'ESCALATED'
              : incident.status,
          },
        });

        await tx.auditLog.create({
          data: {
            entityType: 'INCIDENT',
            entityId: incident.id,
            action: 'SLA_BREACHED',
            newValue: { reason: 'Vi phạm SLA, tự động leo thang' },
            // actorId null = hanh dong tu dong cua he thong
          },
        });
      });
    }

    if (breached.length > 0) {
      this.logger.warn(`${breached.length} ticket vi phạm SLA, đã tự động leo thang`);
    }
  }

  /**
   * Tự động đóng ticket RESOLVED quá X giờ không có phản hồi
   */
  private async autoCloseResolved() {
    const autoCloseHours = await this.systemConfig.getNumber('AUTO_CLOSE_AFTER_HOURS', 24);
    const threshold = new Date(Date.now() - autoCloseHours * 3_600_000);

    const toClose = await this.prisma.incident.findMany({
      where: {
        status: 'RESOLVED',
        resolvedAt: { lt: threshold },
      },
      select: { id: true, ticketNo: true },
    });

    for (const incident of toClose) {
      await this.prisma.$transaction(async (tx) => {
        await tx.incident.update({
          where: { id: incident.id },
          data: { status: 'CLOSED', closedAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            entityType: 'INCIDENT',
            entityId: incident.id,
            action: 'STATUS_CHANGED',
            oldValue: { status: 'RESOLVED' },
            newValue: { status: 'CLOSED', reason: `Tự động đóng sau ${autoCloseHours}h` },
            // actorId null = hanh dong tu dong cua he thong
          },
        });
      });

      this.logger.log(`Tự động đóng ticket ${incident.ticketNo}`);
    }
  }
}
