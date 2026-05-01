import { PrismaService } from '../../infra/prisma/prisma.service';
export declare class DashboardService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getSummary(): Promise<{
        incidents: {
            open: number;
            escalated: number;
            slaBreached: number;
            resolvedToday: number;
            closedToday: number;
        };
        changes: {
            pendingApproval: number;
        };
    }>;
    getSlaReport(from: Date, to: Date): Promise<{
        priority: string;
        label: string;
        total: number;
        breached: number;
        compliance: number;
    }[]>;
    getMttr(from: Date, to: Date): Promise<{
        byPriority: {
            priority: string;
            mttrMinutes: number;
            count: number;
        }[];
        totalMttrMinutes: number;
        totalResolved: number;
    }>;
    getIncidentTrend(from: Date, to: Date): Promise<{
        date: string;
        created: number;
        resolved: number;
    }[]>;
    getIncidentByStatus(from?: Date, to?: Date): Promise<{
        status: string;
        count: number;
    }[]>;
    getIncidentByPriority(): Promise<{
        priority: string;
        count: number;
    }[]>;
    getChangeByStatus(from?: Date, to?: Date): Promise<{
        status: string;
        count: number;
    }[]>;
    private startOfDay;
}
