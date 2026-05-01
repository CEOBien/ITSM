import { PrismaService } from '../../infra/prisma/prisma.service';
import { WorkflowService } from '../../domain/workflow/workflow.service';
import { SlaDomainService } from '../../domain/sla/sla-domain.service';
import { ApprovalService } from '../../domain/approval/approval.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { CacheService } from '../../infra/redis/cache.service';
export declare class AdminService {
    private readonly prisma;
    private readonly workflow;
    private readonly sla;
    private readonly approval;
    private readonly systemConfig;
    private readonly cache;
    constructor(prisma: PrismaService, workflow: WorkflowService, sla: SlaDomainService, approval: ApprovalService, systemConfig: SystemConfigService, cache: CacheService);
    getWorkflowConfigs(entityType?: string): Promise<{
        id: string;
        isActive: boolean;
        entityType: string;
        fromStatus: string;
        toStatus: string;
        requiredPermission: string;
        conditionFn: string | null;
        notifyEventKey: string | null;
        label: string | null;
    }[]>;
    updateWorkflowConfig(id: string, data: Partial<{
        requiredPermission: string;
        label: string;
        conditionFn: string | null;
        notifyEventKey: string | null;
        isActive: boolean;
    }>): Promise<{
        id: string;
        isActive: boolean;
        entityType: string;
        fromStatus: string;
        toStatus: string;
        requiredPermission: string;
        conditionFn: string | null;
        notifyEventKey: string | null;
        label: string | null;
    }>;
    getSlaRules(): Promise<{
        id: string;
        updatedAt: Date;
        isActive: boolean;
        entityType: string;
        priorityCode: string;
        responseMinutes: number;
        resolutionMinutes: number;
        escalateAfterMinutes: number;
        warningThresholdPct: number;
        businessHoursOnly: boolean;
        workStartHour: number;
        workEndHour: number;
        workDays: string;
    }[]>;
    updateSlaRule(id: string, data: Partial<{
        responseMinutes: number;
        resolutionMinutes: number;
        escalateAfterMinutes: number;
        warningThresholdPct: number;
        isActive: boolean;
    }>): Promise<{
        id: string;
        updatedAt: Date;
        isActive: boolean;
        entityType: string;
        priorityCode: string;
        responseMinutes: number;
        resolutionMinutes: number;
        escalateAfterMinutes: number;
        warningThresholdPct: number;
        businessHoursOnly: boolean;
        workStartHour: number;
        workEndHour: number;
        workDays: string;
    }>;
    getApprovalConfigs(): Promise<{
        id: string;
        isActive: boolean;
        entityType: string;
        changeTypeCode: string;
        approverPermission: string;
        minApprovals: number;
        minRejections: number;
        autoApprove: boolean;
        timeoutHours: number | null;
        timeoutAction: string | null;
    }[]>;
    updateApprovalConfig(id: string, data: Partial<{
        minApprovals: number;
        minRejections: number;
        autoApprove: boolean;
        timeoutHours: number | null;
        timeoutAction: string | null;
        isActive: boolean;
    }>): Promise<{
        id: string;
        isActive: boolean;
        entityType: string;
        changeTypeCode: string;
        approverPermission: string;
        minApprovals: number;
        minRejections: number;
        autoApprove: boolean;
        timeoutHours: number | null;
        timeoutAction: string | null;
    }>;
    getSystemConfigs(): Promise<{
        description: string | null;
        updatedAt: Date;
        key: string;
        value: string;
        updatedBy: string | null;
    }[]>;
    updateSystemConfig(key: string, value: string, updatedBy: string): Promise<{
        key: string;
        value: string;
    }>;
    getLookupValues(groupCode?: string): Promise<{
        id: string;
        isActive: boolean;
        code: string;
        label: string;
        groupCode: string;
        orderIndex: number;
        color: string | null;
        metadata: import("@prisma/client/runtime/client").JsonValue | null;
    }[]>;
    createLookupValue(data: {
        groupCode: string;
        code: string;
        label: string;
        orderIndex?: number;
        color?: string;
    }): Promise<{
        id: string;
        isActive: boolean;
        code: string;
        label: string;
        groupCode: string;
        orderIndex: number;
        color: string | null;
        metadata: import("@prisma/client/runtime/client").JsonValue | null;
    }>;
    getRoles(): Promise<({
        _count: {
            userRoles: number;
        };
        rolePermissions: ({
            permission: {
                id: string;
                description: string | null;
                action: string;
                resource: string;
                scope: string;
            };
        } & {
            roleId: string;
            permissionId: string;
        })[];
    } & {
        id: string;
        description: string | null;
        name: string;
        code: string;
        isSystem: boolean;
    })[]>;
    getPermissions(): Promise<{
        id: string;
        description: string | null;
        action: string;
        resource: string;
        scope: string;
    }[]>;
    createRole(data: {
        code: string;
        name: string;
        description?: string;
    }): Promise<{
        id: string;
        description: string | null;
        name: string;
        code: string;
        isSystem: boolean;
    }>;
    updateRole(id: string, data: {
        name?: string;
        description?: string;
    }): Promise<{
        id: string;
        description: string | null;
        name: string;
        code: string;
        isSystem: boolean;
    }>;
    deleteRole(id: string): Promise<{
        id: string;
        description: string | null;
        name: string;
        code: string;
        isSystem: boolean;
    }>;
    setRolePermissions(roleId: string, permissionIds: string[]): Promise<({
        rolePermissions: ({
            permission: {
                id: string;
                description: string | null;
                action: string;
                resource: string;
                scope: string;
            };
        } & {
            roleId: string;
            permissionId: string;
        })[];
    } & {
        id: string;
        description: string | null;
        name: string;
        code: string;
        isSystem: boolean;
    }) | null>;
    getNotificationTemplates(): Promise<{
        isActive: boolean;
        code: string;
        channel: string;
        subjectTemplate: string | null;
        bodyTemplate: string;
    }[]>;
    updateNotificationTemplate(code: string, data: Partial<{
        subjectTemplate: string | null;
        bodyTemplate: string;
        isActive: boolean;
    }>): Promise<{
        isActive: boolean;
        code: string;
        channel: string;
        subjectTemplate: string | null;
        bodyTemplate: string;
    }>;
    getNotificationRules(): Promise<{
        id: string;
        isActive: boolean;
        channel: string;
        eventCode: string;
        recipientPermission: string;
        templateCode: string;
    }[]>;
    updateNotificationRule(id: string, data: Partial<{
        isActive: boolean;
        templateCode: string;
    }>): Promise<{
        id: string;
        isActive: boolean;
        channel: string;
        eventCode: string;
        recipientPermission: string;
        templateCode: string;
    }>;
}
