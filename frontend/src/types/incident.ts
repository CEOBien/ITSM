import type { PaginationParams } from './common';

export interface Incident {
  id: string;
  ticketNo: string;
  title: string;
  description: string;
  status: string;
  priorityCode: string;
  impactCode: string;
  urgencyCode: string;
  categoryCode: string;
  assignedGroupId: string | null;
  assignedUserId: string | null;
  createdBy: string;
  slaResponseDue: string | null;
  slaResolutionDue: string | null;
  slaBreachedAt: string | null;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
  assignedGroup?: {
    id: string; name: string; code: string;
    members?: { userId: string; role: string }[];
  } | null;
  assignedUser?: { id: string; fullName: string; email: string } | null;
  creator?: {
    id: string;
    fullName: string;
    email?: string;
    phone?: string;
    orgUnit?: { id: string; name: string; code: string; level: number } | null;
  };
  comments?: IncidentComment[];
  attachments?: IncidentAttachment[];
  slaWarningAckAt?: string | null;
}

export interface IncidentComment {
  id: string;
  incidentId: string;
  userId: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  user: { id: string; fullName: string };
}

export interface IncidentAttachment {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  filePath: string;
  createdAt: string;
}

export interface CreateIncidentDto {
  title: string;
  description: string;
  impactCode: string;
  urgencyCode: string;
  categoryCode: string;
  assignedGroupId?: string;
}

export type UpdateIncidentDto = Partial<CreateIncidentDto>;

export interface AssignIncidentDto {
  assignedGroupId: string;
  assignedUserId?: string;
  note?: string;
}

export interface IncidentFilters extends PaginationParams {
  status?: string;
  priorityCode?: string;
  categoryCode?: string;
  assignedGroupId?: string;
  assignedUserId?: string;
  search?: string;
}
