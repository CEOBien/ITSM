import { PrismaService } from '../../infra/prisma/prisma.service';
import { PermissionService } from '../../domain/permission/permission.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
export interface CreateUserDto {
    email: string;
    fullName: string;
    password: string;
    phone?: string;
    orgUnitId?: string;
    roleIds?: string[];
}
export interface UpdateUserDto {
    fullName?: string;
    phone?: string;
    orgUnitId?: string;
    isActive?: boolean;
    password?: string;
}
export declare class UserService {
    private readonly prisma;
    private readonly permissionService;
    private readonly logger;
    constructor(prisma: PrismaService, permissionService: PermissionService);
    findAll(pagination: PaginationDto, search?: string): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        orgUnit: {
            id: string;
            name: string;
        } | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        userRoles: ({
            role: {
                id: string;
                name: string;
                code: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
    }>>;
    findOne(id: string): Promise<{
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        userRoles: ({
            role: {
                id: string;
                name: string;
                code: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
    }>;
    create(dto: CreateUserDto): Promise<{
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        userRoles: ({
            role: {
                id: string;
                name: string;
                code: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
    }>;
    update(id: string, dto: UpdateUserDto): Promise<{
        orgUnit: {
            id: string;
            name: string;
        } | null;
        id: string;
        email: string;
        fullName: string;
        phone: string | null;
        isActive: boolean;
    }>;
    assignRole(userId: string, roleId: string): Promise<{
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        userRoles: ({
            role: {
                id: string;
                name: string;
                code: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
    }>;
    revokeRole(userId: string, roleId: string): Promise<{
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
        id: string;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        userRoles: ({
            role: {
                id: string;
                name: string;
                code: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
    }>;
}
