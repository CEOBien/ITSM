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
        id: string;
        isActive: boolean;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
        orgUnit: {
            id: string;
            name: string;
        } | null;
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
        id: string;
        isActive: boolean;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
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
        id: string;
        isActive: boolean;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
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
        id: string;
        isActive: boolean;
        email: string;
        fullName: string;
        phone: string | null;
        orgUnit: {
            id: string;
            name: string;
        } | null;
    }>;
    assignRole(userId: string, roleId: string): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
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
        id: string;
        isActive: boolean;
        createdAt: Date;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
        orgUnit: {
            id: string;
            name: string;
            code: string;
        } | null;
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
