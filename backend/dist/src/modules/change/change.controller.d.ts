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
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
    }>>;
    create(dto: CreateChangeDto, user: AuthUser): Promise<{
        creator: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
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
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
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
            userId: string;
            content: string;
            changeId: string;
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
            comment: string | null;
            userId: string;
            changeId: string;
            vote: string | null;
            votedAt: Date | null;
        })[];
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
    }>;
    getAvailableActions(id: string, user: AuthUser): Promise<ChangeAvailableActionDto[]>;
    update(id: string, dto: UpdateChangeDto, user: AuthUser): Promise<{
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
    }>;
    submit(id: string, user: AuthUser): Promise<{
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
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
            userId: string;
            content: string;
            changeId: string;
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
            comment: string | null;
            userId: string;
            changeId: string;
            vote: string | null;
            votedAt: Date | null;
        })[];
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
    }>;
    schedule(id: string, dto: ScheduleChangeDto, user: AuthUser): Promise<{
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
    }>;
    implement(id: string, user: AuthUser): Promise<{
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
    }>;
    complete(id: string, dto: CompleteChangeDto, user: AuthUser): Promise<{
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        orgUnitId: string | null;
        title: string;
        status: string;
        createdBy: string;
        crNo: string;
        typeCode: string;
        riskLevel: string;
        rollbackPlan: string;
        implementationPlan: string;
        submittedAt: Date | null;
        scheduledAt: Date | null;
        implementedAt: Date | null;
        completedAt: Date | null;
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
        userId: string;
        content: string;
        changeId: string;
    }>;
    getAuditLog(id: string, user: AuthUser): Promise<({
        actor: {
            id: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        action: string;
        entityType: string;
        note: string | null;
        entityId: string;
        oldValue: import("@prisma/client/runtime/client").JsonValue | null;
        newValue: import("@prisma/client/runtime/client").JsonValue | null;
        actorId: string | null;
    })[]>;
}
