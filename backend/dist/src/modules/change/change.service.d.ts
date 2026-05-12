import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { ApprovalService } from '../../domain/approval/approval.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { PermissionService } from '../../domain/permission/permission.service';
import type { AddChangeCommentDto, ChangeAvailableActionDto, ChangeFilterDto, CompleteChangeDto, CreateChangeDto, ScheduleChangeDto, UpdateChangeDto, VoteChangeDto } from './dto/change.dto';
import type { Prisma } from '@prisma/client';
export declare class ChangeService {
    private readonly prisma;
    private readonly workflow;
    private readonly approval;
    private readonly systemConfig;
    private readonly permissionService;
    private readonly eventEmitter;
    private readonly logger;
    constructor(prisma: PrismaService, workflow: WorkflowService, approval: ApprovalService, systemConfig: SystemConfigService, permissionService: PermissionService, eventEmitter: EventEmitter2);
    private getUserOrgUnitId;
    private buildReadScopeWhere;
    private assertCanCommentOnChange;
    getAvailableActionsForUser(changeId: string, userId: string): Promise<ChangeAvailableActionDto[]>;
    create(dto: CreateChangeDto, creatorId: string): Promise<{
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
    findAll(filters: ChangeFilterDto, userId: string): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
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
    findOne(id: string, userId?: string): Promise<{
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
    update(id: string, dto: UpdateChangeDto, actorId: string): Promise<{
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
    submit(id: string, actorId: string): Promise<{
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
    vote(id: string, dto: VoteChangeDto, actorId: string): Promise<{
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
    schedule(id: string, dto: ScheduleChangeDto, actorId: string): Promise<{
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
    implement(id: string, actorId: string): Promise<{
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
    complete(id: string, dto: CompleteChangeDto, actorId: string): Promise<{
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
    addComment(changeId: string, dto: AddChangeCommentDto, userId: string): Promise<{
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
    getAuditLog(changeId: string, userId: string): Promise<({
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
        oldValue: Prisma.JsonValue | null;
        newValue: Prisma.JsonValue | null;
        actorId: string | null;
    })[]>;
    getCalendar(from: string, to: string, userId: string): Promise<({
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
    private generateCrNo;
}
