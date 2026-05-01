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
exports.MonitorService = void 0;
const common_1 = require("@nestjs/common");
const os = require("os");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
let MonitorService = class MonitorService {
    constructor(prisma) {
        this.prisma = prisma;
        this.cpuSample = null;
        this.captureCpuSample();
    }
    captureCpuSample() {
        const cpus = os.cpus();
        let idle = 0;
        let total = 0;
        for (const cpu of cpus) {
            for (const type of Object.values(cpu.times)) {
                total += type;
            }
            idle += cpu.times.idle;
        }
        this.cpuSample = { idle, total };
    }
    getCpuUsage() {
        const cpus = os.cpus();
        let idle = 0;
        let total = 0;
        for (const cpu of cpus) {
            for (const type of Object.values(cpu.times)) {
                total += type;
            }
            idle += cpu.times.idle;
        }
        if (!this.cpuSample) {
            this.cpuSample = { idle, total };
            return 0;
        }
        const diffIdle = idle - this.cpuSample.idle;
        const diffTotal = total - this.cpuSample.total;
        const usage = diffTotal > 0 ? Math.round((1 - diffIdle / diffTotal) * 100) : 0;
        this.cpuSample = { idle, total };
        return Math.max(0, Math.min(100, usage));
    }
    async getMetrics() {
        const [dbStats, sessionStats, incidentStats] = await Promise.allSettled([
            this.getDbStats(),
            this.getSessionStats(),
            this.getIncidentStats(),
        ]);
        const mem = process.memoryUsage();
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        return {
            cpu: {
                usagePct: this.getCpuUsage(),
                cores: os.cpus().length,
                model: os.cpus()[0]?.model?.trim() ?? 'Unknown',
            },
            memory: {
                totalMb: Math.round(totalMem / 1024 / 1024),
                usedMb: Math.round(usedMem / 1024 / 1024),
                freeMb: Math.round(freeMem / 1024 / 1024),
                usagePct: Math.round((usedMem / totalMem) * 100),
            },
            process: {
                uptimeSeconds: Math.round(process.uptime()),
                heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
                heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
                rssMb: Math.round(mem.rss / 1024 / 1024),
                pid: process.pid,
                nodeVersion: process.version,
            },
            system: {
                hostname: os.hostname(),
                platform: `${os.type()} ${os.release()}`,
                osUptimeSeconds: Math.round(os.uptime()),
                loadAvg: os.loadavg().map((v) => Math.round(v * 100) / 100),
            },
            database: dbStats.status === 'fulfilled' ? dbStats.value : {
                status: 'error', activeIncidents: 0, totalIncidents: 0, totalUsers: 0, totalChanges: 0,
            },
            sessions: sessionStats.status === 'fulfilled' ? sessionStats.value : {
                activeUsersLast1h: 0, activeUsersLast24h: 0,
            },
            incidentStats: incidentStats.status === 'fulfilled' ? incidentStats.value : {
                byStatus: {}, slaBreached: 0, slaWarning: 0,
            },
            timestamp: new Date().toISOString(),
        };
    }
    async getDbStats() {
        const [totalIncidents, activeIncidents, totalUsers, totalChanges] = await Promise.all([
            this.prisma.incident.count(),
            this.prisma.incident.count({ where: { status: { notIn: ['CLOSED', 'RESOLVED'] } } }),
            this.prisma.user.count({ where: { isActive: true } }),
            this.prisma.change.count(),
        ]);
        return { status: 'ok', activeIncidents, totalIncidents, totalUsers, totalChanges };
    }
    async getSessionStats() {
        const now = new Date();
        const [last1h, last24h] = await Promise.all([
            this.prisma.user.count({
                where: { lastLoginAt: { gte: new Date(now.getTime() - 3_600_000) } },
            }),
            this.prisma.user.count({
                where: { lastLoginAt: { gte: new Date(now.getTime() - 86_400_000) } },
            }),
        ]);
        return { activeUsersLast1h: last1h, activeUsersLast24h: last24h };
    }
    async getIncidentStats() {
        const [incidents, slaBreached] = await Promise.all([
            this.prisma.incident.groupBy({ by: ['status'], _count: { id: true } }),
            this.prisma.incident.count({
                where: {
                    status: { notIn: ['CLOSED', 'RESOLVED'] },
                    slaResolutionDue: { lt: new Date() },
                },
            }),
        ]);
        const warningWindow = new Date(Date.now() + 30 * 60_000);
        const slaWarning = await this.prisma.incident.count({
            where: {
                status: { notIn: ['CLOSED', 'RESOLVED'] },
                slaResolutionDue: { lte: warningWindow, gt: new Date() },
            },
        });
        const byStatus = {};
        for (const row of incidents) {
            byStatus[row.status] = row._count.id;
        }
        return { byStatus, slaBreached, slaWarning };
    }
};
exports.MonitorService = MonitorService;
exports.MonitorService = MonitorService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], MonitorService);
//# sourceMappingURL=monitor.service.js.map