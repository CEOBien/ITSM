import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { SlaDomainService } from '../../domain/sla/sla-domain.service';
import { PriorityService } from '../../domain/priority/priority.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { AssignmentGroupService } from '../assignment-group/assignment-group.service';
import { PermissionService } from '../../domain/permission/permission.service';
import type { CreateIncidentDto, UpdateIncidentDto, AssignIncidentDto, TransitionIncidentDto, ResolveIncidentDto, TakeIncidentDto, TransferGroupDto, AddCommentDto, AvailableActionDto, IncidentFilterDto } from './dto/incident.dto';
import type { Prisma } from '@prisma/client';
export declare class IncidentService {
    private readonly prisma;
    private readonly workflow;
    private readonly sla;
    private readonly priority;
    private readonly systemConfig;
    private readonly assignmentGroupService;
    private readonly permissionService;
    private readonly eventEmitter;
    private readonly logger;
    constructor(prisma: PrismaService, workflow: WorkflowService, sla: SlaDomainService, priority: PriorityService, systemConfig: SystemConfigService, assignmentGroupService: AssignmentGroupService, permissionService: PermissionService, eventEmitter: EventEmitter2);
    private buildReadScopeWhere;
    private getUserGroupIds;
    private assertCanCommentOnIncident;
    private assertUserCanAct;
    private findDefaultGroup;
    create(dto: CreateIncidentDto, creatorId: string): Promise<{
        creator: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    findAll(filters: IncidentFilterDto, userId: string): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        assignedGroup: {
            id: string;
            name: string;
        } | null;
        assignedUser: {
            id: string;
            email: string;
            fullName: string;
        } | null;
        creator: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>>;
    findOne(id: string, userId?: string): Promise<{
        comments: ({
            user: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            content: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            incidentId: string;
            isInternal: boolean;
        })[];
        assignedGroup: {
            id: string;
            name: string;
            code: string;
            members: {
                userId: string;
                role: string;
            }[];
        } | null;
        assignedUser: {
            id: string;
            email: string;
            fullName: string;
        } | null;
        creator: {
            id: string;
            email: string;
            fullName: string;
            phone: string | null;
            orgUnit: {
                id: string;
                name: string;
                code: string;
                level: number;
            } | null;
        };
        attachments: {
            id: string;
            createdAt: Date;
            incidentId: string;
            fileName: string;
            fileSize: number;
            mimeType: string;
            filePath: string;
            uploadedBy: string;
        }[];
    } & {
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    update(id: string, dto: UpdateIncidentDto, actorId: string): Promise<{
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    assign(id: string, dto: AssignIncidentDto, actorId: string): Promise<{
        assignedGroup: {
            id: string;
            name: string;
        } | null;
    } & {
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    take(id: string, dto: TakeIncidentDto, actorId: string): Promise<{
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    transferGroup(id: string, dto: TransferGroupDto, actorId: string): Promise<{
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    transition(id: string, dto: TransitionIncidentDto, actorId: string): Promise<{
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    resolve(id: string, dto: ResolveIncidentDto, actorId: string): Promise<{
        id: string;
        description: string;
        title: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        priorityCode: string;
        ticketNo: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
    }>;
    addComment(incidentId: string, dto: AddCommentDto, userId: string): Promise<{
        user: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        content: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        incidentId: string;
        isInternal: boolean;
    }>;
    getAuditLog(incidentId: string, userId: string): Promise<({
        actor: {
            id: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        note: string | null;
        entityType: string;
        action: string;
        entityId: string;
        oldValue: Prisma.JsonValue | null;
        newValue: Prisma.JsonValue | null;
        actorId: string | null;
    })[]>;
    uploadAttachment(incidentId: string, file: Express.Multer.File, userId: string): Promise<{
        id: string;
        createdAt: Date;
        incidentId: string;
        fileName: string;
        fileSize: number;
        mimeType: string;
        filePath: string;
        uploadedBy: string;
    }>;
    getAttachmentFile(incidentId: string, attachmentId: string, userId: string): Promise<{
        absolutePath: string;
        fileName: string;
        mimeType: string;
    }>;
    getAvailableActionsForUser(incidentId: string, userId: string): Promise<AvailableActionDto[]>;
    private generateTicketNo;
}
