import { DashboardService } from './dashboard.service';
export declare class DashboardController {
    private readonly dashboardService;
    constructor(dashboardService: DashboardService);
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
    getSlaReport(from?: string, to?: string): Promise<{
        priority: string;
        label: string;
        total: number;
        breached: number;
        compliance: number;
    }[]>;
    getMttr(from?: string, to?: string): Promise<{
        byPriority: {
            priority: string;
            mttrMinutes: number;
            count: number;
        }[];
        totalMttrMinutes: number;
        totalResolved: number;
    }>;
    getIncidentTrend(from?: string, to?: string): Promise<{
        date: string;
        created: number;
        resolved: number;
    }[]>;
    getIncidentByPriority(): Promise<{
        priority: string;
        count: number;
    }[]>;
    getIncidentByStatus(from?: string, to?: string): Promise<{
        status: string;
        count: number;
    }[]>;
    getChangeByStatus(from?: string, to?: string): Promise<{
        status: string;
        count: number;
    }[]>;
}
