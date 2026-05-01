import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';

/**
 * DashboardService — cung cap du lieu tong hop, chart va metrics cho dashboard
 */
@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tong hop: so ticket mo, SLA breach, CR pending
   */
  async getSummary() {
    const [
      openIncidents,
      slaBreachedIncidents,
      pendingChanges,
      escalatedIncidents,
      resolvedToday,
      closedToday,
    ] = await Promise.all([
      this.prisma.incident.count({ where: { status: { notIn: ['RESOLVED', 'CLOSED'] } } }),
      this.prisma.incident.count({
        where: { status: { notIn: ['RESOLVED', 'CLOSED'] }, slaResolutionDue: { lt: new Date() } },
      }),
      this.prisma.change.count({ where: { status: 'SUBMITTED' } }),
      this.prisma.incident.count({ where: { status: 'ESCALATED' } }),
      this.prisma.incident.count({
        where: { status: 'RESOLVED', resolvedAt: { gte: this.startOfDay() } },
      }),
      this.prisma.incident.count({
        where: { status: 'CLOSED', closedAt: { gte: this.startOfDay() } },
      }),
    ]);

    return {
      incidents: {
        open: openIncidents,
        escalated: escalatedIncidents,
        slaBreached: slaBreachedIncidents,
        resolvedToday,
        closedToday,
      },
      changes: {
        pendingApproval: pendingChanges,
      },
    };
  }

  /**
   * Bao cao ti le tuan thu SLA theo priority (so ticket, so breach, % compliance)
   */
  async getSlaReport(from: Date, to: Date) {
    const priorities = await this.prisma.lookupValue.findMany({
      where: { groupCode: 'PRIORITY', isActive: true },
      orderBy: { orderIndex: 'asc' },
      select: { code: true, label: true },
    });

    const priorityCodes = priorities.length > 0
      ? priorities.map((p) => p.code)
      : ['P1', 'P2', 'P3', 'P4'];

    const results = await Promise.all(
      priorityCodes.map(async (priorityCode) => {
        const label = priorities.find((p) => p.code === priorityCode)?.label ?? priorityCode;

        const [total, breached] = await Promise.all([
          this.prisma.incident.count({
            where: { priorityCode, createdAt: { gte: from, lte: to } },
          }),
          this.prisma.incident.count({
            where: {
              priorityCode,
              createdAt: { gte: from, lte: to },
              slaBreachedAt: { not: null },
            },
          }),
        ]);

        const compliance = total > 0 ? Math.round(((total - breached) / total) * 100) : 100;
        return { priority: priorityCode, label, total, breached, compliance };
      }),
    );

    return results;
  }

  /**
   * MTTR (Mean Time to Resolve) theo priority — don vi: phut
   * Chi tinh tren ticket da RESOLVED trong khoang thoi gian
   */
  async getMttr(from: Date, to: Date) {
    const resolved = await this.prisma.incident.findMany({
      where: {
        status: { in: ['RESOLVED', 'CLOSED'] },
        resolvedAt: { gte: from, lte: to, not: null },
      },
      select: { priorityCode: true, createdAt: true, resolvedAt: true },
    });

    const grouped = new Map<string, number[]>();
    for (const inc of resolved) {
      if (!inc.resolvedAt) continue;
      const minutes = Math.round((inc.resolvedAt.getTime() - inc.createdAt.getTime()) / 60_000);
      const list = grouped.get(inc.priorityCode) ?? [];
      list.push(minutes);
      grouped.set(inc.priorityCode, list);
    }

    const result: { priority: string; mttrMinutes: number; count: number }[] = [];
    for (const [priority, times] of grouped.entries()) {
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      result.push({ priority, mttrMinutes: avg, count: times.length });
    }

    // Tong the
    const allTimes = resolved
      .filter((i) => i.resolvedAt)
      .map((i) => Math.round((i.resolvedAt!.getTime() - i.createdAt.getTime()) / 60_000));

    const totalMttr = allTimes.length > 0
      ? Math.round(allTimes.reduce((a, b) => a + b, 0) / allTimes.length)
      : 0;

    return {
      byPriority: result.sort((a, b) => a.priority.localeCompare(b.priority)),
      totalMttrMinutes: totalMttr,
      totalResolved: allTimes.length,
    };
  }

  /**
   * Xu huong su co theo ngay trong khoang from -> to
   */
  async getIncidentTrend(from: Date, to: Date) {
    const results = [];
    const cursor = new Date(from);
    cursor.setHours(0, 0, 0, 0);
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);

    while (cursor <= end) {
      const dateStr = cursor.toISOString().split('T')[0]!;
      const startOfDay = new Date(cursor);
      const endOfDay = new Date(cursor);
      endOfDay.setHours(23, 59, 59, 999);

      const [created, resolved] = await Promise.all([
        this.prisma.incident.count({ where: { createdAt: { gte: startOfDay, lte: endOfDay } } }),
        this.prisma.incident.count({ where: { resolvedAt: { gte: startOfDay, lte: endOfDay } } }),
      ]);

      results.push({ date: dateStr, created, resolved });
      cursor.setDate(cursor.getDate() + 1);
    }

    return results;
  }

  /**
   * Phan bo so luong incident theo trang thai.
   * Neu truyen from/to: dem ticket tao trong khoang do.
   * Neu khong truyen: dem tat ca ticket theo trang thai hien tai.
   */
  async getIncidentByStatus(from?: Date, to?: Date) {
    const statusGroups = await this.prisma.incident.groupBy({
      by: ['status'],
      _count: { id: true },
      where: from && to ? { createdAt: { gte: from, lte: to } } : undefined,
      orderBy: { _count: { id: 'desc' } },
    });

    return statusGroups.map((g) => ({ status: g.status, count: g._count.id }));
  }

  /**
   * Phan bo theo priority (ticket dang mo)
   */
  async getIncidentByPriority() {
    const statuses = ['NEW', 'IN_PROGRESS', 'ESCALATED'];

    return Promise.all(
      ['P1', 'P2', 'P3', 'P4'].map(async (priority) => {
        const count = await this.prisma.incident.count({
          where: { priorityCode: priority, status: { in: statuses } },
        });
        return { priority, count };
      }),
    );
  }

  /**
   * Phan bo Change Request theo trang thai.
   * Neu truyen from/to: dem CR tao trong khoang do.
   */
  async getChangeByStatus(from?: Date, to?: Date) {
    const statusGroups = await this.prisma.change.groupBy({
      by: ['status'],
      _count: { id: true },
      where: from && to ? { createdAt: { gte: from, lte: to } } : undefined,
      orderBy: { _count: { id: 'desc' } },
    });

    return statusGroups.map((g) => ({ status: g.status, count: g._count.id }));
  }

  private startOfDay(): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
}
