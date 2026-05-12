import type { PaginationParams } from './common';

export interface Change {
  id: string;
  crNo: string;
  title: string;
  description: string;
  typeCode: string;
  status: string;
  riskLevel: string;
  rollbackPlan: string;
  implementationPlan: string;
  orgUnitId: string | null;
  createdBy: string;
  submittedAt: string | null;
  scheduledAt: string | null;
  implementedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  creator?: { id: string; fullName: string; email: string };
  orgUnit?: { id: string; name: string } | null;
  approvals?: ChangeApproval[];
  comments?: ChangeComment[];
}

export interface ChangeApproval {
  id: string;
  changeId: string;
  userId: string;
  vote: 'APPROVE' | 'REJECT' | null;
  comment: string | null;
  votedAt: string | null;
  createdAt: string;
  user: { id: string; fullName: string };
}

export interface ChangeComment {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; fullName: string };
}

export interface CreateChangeDto {
  title: string;
  description: string;
  typeCode: string;
  riskLevel: string;
  rollbackPlan: string;
  implementationPlan: string;
  orgUnitId?: string;
  scheduledAt?: string;
}

export interface ChangeFilters extends PaginationParams {
  status?: string;
  typeCode?: string;
  riskLevel?: string;
  createdBy?: string;
  search?: string;
}
