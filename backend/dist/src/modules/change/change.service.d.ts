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
    update(id: string, dto: UpdateChangeDto, actorId: string): Promise<{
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
    submit(id: string, actorId: string): Promise<{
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
    schedule(id: string, dto: ScheduleChangeDto, actorId: string): Promise<{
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
    implement(id: string, actorId: string): Promise<{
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
    complete(id: string, dto: CompleteChangeDto, actorId: string): Promise<{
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
    addComment(changeId: string, dto: AddChangeCommentDto, userId: string): Promise<{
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
    getAuditLog(changeId: string, userId: string): Promise<({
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
        oldValue: Prisma.JsonValue | null;
        newValue: Prisma.JsonValue | null;
        actorId: string | null;
        note: string | null;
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
    private generateCrNo;
}
