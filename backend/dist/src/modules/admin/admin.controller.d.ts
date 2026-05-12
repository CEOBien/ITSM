import { AdminService } from './admin.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class AdminController {
    private readonly adminService;
    constructor(adminService: AdminService);
    getWorkflowConfigs(entityType?: string): Promise<{
        id: string;
        isActive: boolean;
        label: string | null;
        entityType: string;
        fromStatus: string;
        toStatus: string;
        requiredPermission: string;
        conditionFn: string | null;
        notifyEventKey: string | null;
    }[]>;
    updateWorkflowConfig(id: string, data: Record<string, unknown>): Promise<{
        id: string;
        isActive: boolean;
        label: string | null;
        entityType: string;
        fromStatus: string;
        toStatus: string;
        requiredPermission: string;
        conditionFn: string | null;
        notifyEventKey: string | null;
    }>;
    getSlaRules(): Promise<{
        id: string;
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
        updatedAt: Date;
    }[]>;
    updateSlaRule(id: string, data: Record<string, unknown>): Promise<{
        id: string;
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
        updatedAt: Date;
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
    updateApprovalConfig(id: string, data: Record<string, unknown>): Promise<{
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
    updateSystemConfig(key: string, value: string, user: AuthUser): Promise<{
        key: string;
        value: string;
    }>;
    getLookupValues(groupCode?: string): Promise<{
        id: string;
        code: string;
        isActive: boolean;
        color: string | null;
        groupCode: string;
        label: string;
        orderIndex: number;
        metadata: import("@prisma/client/runtime/client").JsonValue | null;
    }[]>;
    createLookupValue(data: Parameters<AdminService['createLookupValue']>[0]): Promise<{
        id: string;
        code: string;
        isActive: boolean;
        color: string | null;
        groupCode: string;
        label: string;
        orderIndex: number;
        metadata: import("@prisma/client/runtime/client").JsonValue | null;
    }>;
    getRoles(): Promise<({
        rolePermissions: ({
            permission: {
                id: string;
                description: string | null;
                resource: string;
                action: string;
                scope: string;
            };
        } & {
            roleId: string;
            permissionId: string;
        })[];
        _count: {
            userRoles: number;
        };
    } & {
        id: string;
        code: string;
        name: string;
        description: string | null;
        isSystem: boolean;
    })[]>;
    getPermissions(): Promise<{
        id: string;
        description: string | null;
        resource: string;
        action: string;
        scope: string;
    }[]>;
    createRole(body: {
        code: string;
        name: string;
        description?: string;
    }): Promise<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isSystem: boolean;
    }>;
    updateRole(id: string, body: {
        name?: string;
        description?: string;
    }): Promise<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isSystem: boolean;
    }>;
    deleteRole(id: string): Promise<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isSystem: boolean;
    }>;
    setRolePermissions(id: string, body: {
        permissionIds: string[];
    }): Promise<({
        rolePermissions: ({
            permission: {
                id: string;
                description: string | null;
                resource: string;
                action: string;
                scope: string;
            };
        } & {
            roleId: string;
            permissionId: string;
        })[];
    } & {
        id: string;
        code: string;
        name: string;
        description: string | null;
        isSystem: boolean;
    }) | null>;
    getNotificationTemplates(): Promise<{
        code: string;
        isActive: boolean;
        channel: string;
        subjectTemplate: string | null;
        bodyTemplate: string;
    }[]>;
    updateNotificationTemplate(code: string, data: Record<string, unknown>): Promise<{
        code: string;
        isActive: boolean;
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
    updateNotificationRule(id: string, data: Record<string, unknown>): Promise<{
        id: string;
        isActive: boolean;
        channel: string;
        eventCode: string;
        recipientPermission: string;
        templateCode: string;
    }>;
}
