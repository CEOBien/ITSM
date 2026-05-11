import { StreamableFile } from '@nestjs/common';
import { IncidentService } from './incident.service';
import { AddCommentDto, AssignIncidentDto, CreateIncidentDto, IncidentFilterDto, ResolveIncidentDto, TakeIncidentDto, TransferGroupDto, TransitionIncidentDto, UpdateIncidentDto } from './dto/incident.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class IncidentController {
    private readonly incidentService;
    constructor(incidentService: IncidentService);
    findAll(filters: IncidentFilterDto, user: AuthUser): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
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
    create(dto: CreateIncidentDto, user: AuthUser): Promise<{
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
    findOne(id: string, user: AuthUser): Promise<{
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
    getAvailableActions(id: string, user: AuthUser): Promise<import("./dto/incident.dto").AvailableActionDto[]>;
    update(id: string, dto: UpdateIncidentDto, user: AuthUser): Promise<{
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
    assign(id: string, dto: AssignIncidentDto, user: AuthUser): Promise<{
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
    take(id: string, dto: TakeIncidentDto, user: AuthUser): Promise<{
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
    transferGroup(id: string, dto: TransferGroupDto, user: AuthUser): Promise<{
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
    transition(id: string, dto: TransitionIncidentDto, user: AuthUser): Promise<{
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
    resolve(id: string, dto: ResolveIncidentDto, user: AuthUser): Promise<{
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
    addComment(id: string, dto: AddCommentDto, user: AuthUser): Promise<{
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
    getAuditLog(id: string, user: AuthUser): Promise<({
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
        oldValue: import("@prisma/client/runtime/client").JsonValue | null;
        newValue: import("@prisma/client/runtime/client").JsonValue | null;
        actorId: string | null;
    })[]>;
    uploadAttachment(id: string, file: Express.Multer.File, user: AuthUser): Promise<{
        id: string;
        createdAt: Date;
        incidentId: string;
        fileName: string;
        fileSize: number;
        mimeType: string;
        filePath: string;
        uploadedBy: string;
    }>;
    downloadAttachment(id: string, attachmentId: string, user: AuthUser): Promise<StreamableFile>;
    private static buildAttachmentContentDisposition;
}
