import { PrismaService } from '../../infra/prisma/prisma.service';
export interface SystemMetrics {
    cpu: {
        usagePct: number;
        cores: number;
        model: string;
    };
    memory: {
        totalMb: number;
        usedMb: number;
        freeMb: number;
        usagePct: number;
    };
    process: {
        uptimeSeconds: number;
        heapUsedMb: number;
        heapTotalMb: number;
        rssMb: number;
        pid: number;
        nodeVersion: string;
    };
    system: {
        hostname: string;
        platform: string;
        osUptimeSeconds: number;
        loadAvg: number[];
    };
    database: {
        status: 'ok' | 'error';
        activeIncidents: number;
        totalIncidents: number;
        totalUsers: number;
        totalChanges: number;
    };
    sessions: {
        activeUsersLast1h: number;
        activeUsersLast24h: number;
    };
    incidentStats: {
        byStatus: Record<string, number>;
        slaBreached: number;
        slaWarning: number;
    };
    timestamp: string;
}
export declare class MonitorService {
    private readonly prisma;
    private cpuSample;
    constructor(prisma: PrismaService);
    private captureCpuSample;
    private getCpuUsage;
    getMetrics(): Promise<SystemMetrics>;
    private getDbStats;
    private getSessionStats;
    private getIncidentStats;
}
