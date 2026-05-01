import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionService } from '../../domain/permission/permission.service';
export interface PermissionContext {
    ownerId?: string;
    groupId?: string;
    userGroupIds?: string[];
}
declare module 'express' {
    interface Request {
        permissionContext?: PermissionContext;
    }
}
export declare class PermissionGuard implements CanActivate {
    private readonly reflector;
    private readonly permissionService;
    constructor(reflector: Reflector, permissionService: PermissionService);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private resolveContext;
}
