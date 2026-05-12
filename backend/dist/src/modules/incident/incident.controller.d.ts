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
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>>;
    create(dto: CreateIncidentDto, user: AuthUser): Promise<{
        creator: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    findOne(id: string, user: AuthUser): Promise<{
        comments: ({
            user: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string;
            incidentId: string;
            content: string;
            isInternal: boolean;
        })[];
        assignedGroup: {
            id: string;
            name: string;
            code: string;
            members: {
                role: string;
                userId: string;
            }[];
        } | null;
        assignedUser: {
            id: string;
            email: string;
            fullName: string;
        } | null;
        creator: {
            orgUnit: {
                id: string;
                name: string;
                code: string;
                level: number;
            } | null;
            id: string;
            email: string;
            fullName: string;
            phone: string | null;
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
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    getAvailableActions(id: string, user: AuthUser): Promise<import("./dto/incident.dto").AvailableActionDto[]>;
    update(id: string, dto: UpdateIncidentDto, user: AuthUser): Promise<{
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    assign(id: string, dto: AssignIncidentDto, user: AuthUser): Promise<{
        assignedGroup: {
            id: string;
            name: string;
        } | null;
    } & {
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    take(id: string, dto: TakeIncidentDto, user: AuthUser): Promise<{
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    transferGroup(id: string, dto: TransferGroupDto, user: AuthUser): Promise<{
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    transition(id: string, dto: TransitionIncidentDto, user: AuthUser): Promise<{
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    resolve(id: string, dto: ResolveIncidentDto, user: AuthUser): Promise<{
        id: string;
        ticketNo: string;
        title: string;
        description: string;
        status: string;
        priorityCode: string;
        impactCode: string;
        urgencyCode: string;
        categoryCode: string;
        slaResponseDue: Date | null;
        slaResolutionDue: Date | null;
        slaBreachedAt: Date | null;
        slaWarningAckAt: Date | null;
        firstResponseAt: Date | null;
        resolvedAt: Date | null;
        closedAt: Date | null;
        resolutionNote: string | null;
        createdAt: Date;
        updatedAt: Date;
        assignedGroupId: string | null;
        assignedUserId: string | null;
        createdBy: string;
    }>;
    addComment(id: string, dto: AddCommentDto, user: AuthUser): Promise<{
        user: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        incidentId: string;
        content: string;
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
        entityType: string;
        entityId: string;
        action: string;
        oldValue: import("@prisma/client/runtime/client").JsonValue | null;
        newValue: import("@prisma/client/runtime/client").JsonValue | null;
        actorId: string | null;
        note: string | null;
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
    deleteAttachment(id: string, attachmentId: string, user: AuthUser): Promise<{
        deleted: boolean;
    }>;
    downloadAttachment(id: string, attachmentId: string, user: AuthUser): Promise<StreamableFile>;
    private static buildAttachmentContentDisposition;
}
