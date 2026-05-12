import { api } from './axios';

export interface DashboardSummary {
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
}

export interface SlaReportItem {
  priority: string;
  label: string;
  total: number;
  breached: number;
  compliance: number;
}

export interface MttrData {
  byPriority: { priority: string; mttrMinutes: number; count: number }[];
  totalMttrMinutes: number;
  totalResolved: number;
}

export interface TrendPoint {
  date: string;
  created: number;
  resolved: number;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface PriorityCount {
  priority: string;
  count: number;
}

const unwrap = <T>(res: { data: { data: T } }) => res.data.data;

export const dashboardApi = {
  getSummary: () =>
    api.get<{ data: DashboardSummary }>('/dashboard/summary').then(unwrap),

  getSlaReport: (from?: string, to?: string) =>
    api
      .get<{ data: SlaReportItem[] }>('/dashboard/sla-report', { params: { from, to } })
      .then(unwrap),

  getMttr: (from?: string, to?: string) =>
    api
      .get<{ data: MttrData }>('/dashboard/mttr', { params: { from, to } })
      .then(unwrap),

  getIncidentTrend: (from?: string, to?: string) =>
    api
      .get<{ data: TrendPoint[] }>('/dashboard/incident-trend', { params: { from, to } })
      .then(unwrap),

  getIncidentByStatus: (from?: string, to?: string) =>
    api.get<{ data: StatusCount[] }>('/dashboard/incident-by-status', { params: { from, to } }).then(unwrap),

  getChangeByStatus: (from?: string, to?: string) =>
    api.get<{ data: StatusCount[] }>('/dashboard/change-by-status', { params: { from, to } }).then(unwrap),
};
