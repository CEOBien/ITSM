import { UserService, CreateUserDto, UpdateUserDto } from './user.service';
import { UserListQueryDto } from './dto/user-list-query.dto';
export declare class UserController {
    private readonly userService;
    constructor(userService: UserService);
    findAll(query: UserListQueryDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        userRoles: ({
            role: {
                id: string;
                code: string;
                name: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
        orgUnit: {
            id: string;
            name: string;
        } | null;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
    }>>;
    create(dto: CreateUserDto): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        userRoles: ({
            role: {
                id: string;
                code: string;
                name: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
        orgUnit: {
            id: string;
            code: string;
            name: string;
        } | null;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
    }>;
    findOne(id: string): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        userRoles: ({
            role: {
                id: string;
                code: string;
                name: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
        orgUnit: {
            id: string;
            code: string;
            name: string;
        } | null;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
    }>;
    update(id: string, dto: UpdateUserDto): Promise<{
        id: string;
        isActive: boolean;
        orgUnit: {
            id: string;
            name: string;
        } | null;
        email: string;
        fullName: string;
        phone: string | null;
    }>;
    assignRole(id: string, roleId: string): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        userRoles: ({
            role: {
                id: string;
                code: string;
                name: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
        orgUnit: {
            id: string;
            code: string;
            name: string;
        } | null;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
    }>;
    revokeRole(id: string, roleId: string): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        userRoles: ({
            role: {
                id: string;
                code: string;
                name: string;
            };
        } & {
            createdAt: Date;
            orgUnitId: string | null;
            userId: string;
            roleId: string;
            expiresAt: Date | null;
        })[];
        orgUnit: {
            id: string;
            code: string;
            name: string;
        } | null;
        email: string;
        fullName: string;
        phone: string | null;
        lastLoginAt: Date | null;
    }>;
}
