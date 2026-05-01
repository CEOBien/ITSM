import { ChangeService } from './change.service';
import { AddChangeCommentDto, ChangeAvailableActionDto, ChangeFilterDto, CompleteChangeDto, CreateChangeDto, ScheduleChangeDto, UpdateChangeDto, VoteChangeDto } from './dto/change.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class ChangeController {
    private readonly changeService;
    constructor(changeService: ChangeService);
    findAll(filters: ChangeFilterDto, user: AuthUser): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        creator: {
            id: string;
            fullName: string;
        };
        approvals: {
            userId: string;
            vote: string | null;
        }[];
    } & {
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>>;
    create(dto: CreateChangeDto, user: AuthUser): Promise<{
        creator: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    getCalendar(from: string, to: string, user: AuthUser): Promise<({
        orgUnit: {
            id: string;
            name: string;
        } | null;
        creator: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    })[]>;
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
            changeId: string;
            userId: string;
            content: string;
        })[];
        orgUnit: {
            id: string;
            name: string;
        } | null;
        creator: {
            id: string;
            email: string;
            fullName: string;
        };
        approvals: ({
            user: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            changeId: string;
            userId: string;
            vote: string | null;
            comment: string | null;
            votedAt: Date | null;
        })[];
    } & {
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    getAvailableActions(id: string, user: AuthUser): Promise<ChangeAvailableActionDto[]>;
    update(id: string, dto: UpdateChangeDto, user: AuthUser): Promise<{
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    submit(id: string, user: AuthUser): Promise<{
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    vote(id: string, dto: VoteChangeDto, user: AuthUser): Promise<{
        comments: ({
            user: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            changeId: string;
            userId: string;
            content: string;
        })[];
        orgUnit: {
            id: string;
            name: string;
        } | null;
        creator: {
            id: string;
            email: string;
            fullName: string;
        };
        approvals: ({
            user: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            changeId: string;
            userId: string;
            vote: string | null;
            comment: string | null;
            votedAt: Date | null;
        })[];
    } & {
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    schedule(id: string, dto: ScheduleChangeDto, user: AuthUser): Promise<{
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    implement(id: string, user: AuthUser): Promise<{
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    complete(id: string, dto: CompleteChangeDto, user: AuthUser): Promise<{
        id: string;
        crNo: string;
        title: string;
        description: string;
        typeCode: string;
        status: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        createdBy: string;
    }>;
    addComment(id: string, dto: AddChangeCommentDto, user: AuthUser): Promise<{
        user: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        changeId: string;
        userId: string;
        content: string;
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
}
