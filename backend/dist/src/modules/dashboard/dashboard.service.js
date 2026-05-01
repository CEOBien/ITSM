"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
let DashboardService = class DashboardService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getSummary() {
        const [openIncidents, slaBreachedIncidents, pendingChanges, escalatedIncidents, resolvedToday, closedToday,] = await Promise.all([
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
    async getSlaReport(from, to) {
        const priorities = await this.prisma.lookupValue.findMany({
            where: { groupCode: 'PRIORITY', isActive: true },
            orderBy: { orderIndex: 'asc' },
            select: { code: true, label: true },
        });
        const priorityCodes = priorities.length > 0
            ? priorities.map((p) => p.code)
            : ['P1', 'P2', 'P3', 'P4'];
        const results = await Promise.all(priorityCodes.map(async (priorityCode) => {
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
        }));
        return results;
    }
    async getMttr(from, to) {
        const resolved = await this.prisma.incident.findMany({
            where: {
                status: { in: ['RESOLVED', 'CLOSED'] },
                resolvedAt: { gte: from, lte: to, not: null },
            },
            select: { priorityCode: true, createdAt: true, resolvedAt: true },
        });
        const grouped = new Map();
        for (const inc of resolved) {
            if (!inc.resolvedAt)
                continue;
            const minutes = Math.round((inc.resolvedAt.getTime() - inc.createdAt.getTime()) / 60_000);
            const list = grouped.get(inc.priorityCode) ?? [];
            list.push(minutes);
            grouped.set(inc.priorityCode, list);
        }
        const result = [];
        for (const [priority, times] of grouped.entries()) {
            const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
            result.push({ priority, mttrMinutes: avg, count: times.length });
        }
        const allTimes = resolved
            .filter((i) => i.resolvedAt)
            .map((i) => Math.round((i.resolvedAt.getTime() - i.createdAt.getTime()) / 60_000));
        const totalMttr = allTimes.length > 0
            ? Math.round(allTimes.reduce((a, b) => a + b, 0) / allTimes.length)
            : 0;
        return {
            byPriority: result.sort((a, b) => a.priority.localeCompare(b.priority)),
            totalMttrMinutes: totalMttr,
            totalResolved: allTimes.length,
        };
    }
    async getIncidentTrend(from, to) {
        const results = [];
        const cursor = new Date(from);
        cursor.setHours(0, 0, 0, 0);
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        while (cursor <= end) {
            const dateStr = cursor.toISOString().split('T')[0];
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
    async getIncidentByStatus(from, to) {
        const statusGroups = await this.prisma.incident.groupBy({
            by: ['status'],
            _count: { id: true },
            where: from && to ? { createdAt: { gte: from, lte: to } } : undefined,
            orderBy: { _count: { id: 'desc' } },
        });
        return statusGroups.map((g) => ({ status: g.status, count: g._count.id }));
    }
    async getIncidentByPriority() {
        const statuses = ['NEW', 'IN_PROGRESS', 'ESCALATED'];
        return Promise.all(['P1', 'P2', 'P3', 'P4'].map(async (priority) => {
            const count = await this.prisma.incident.count({
                where: { priorityCode: priority, status: { in: statuses } },
            });
            return { priority, count };
        }));
    }
    async getChangeByStatus(from, to) {
        const statusGroups = await this.prisma.change.groupBy({
            by: ['status'],
            _count: { id: true },
            where: from && to ? { createdAt: { gte: from, lte: to } } : undefined,
            orderBy: { _count: { id: 'desc' } },
        });
        return statusGroups.map((g) => ({ status: g.status, count: g._count.id }));
    }
    startOfDay() {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map