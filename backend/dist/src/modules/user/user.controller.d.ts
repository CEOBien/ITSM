import { UserService, CreateUserDto, UpdateUserDto } from './user.service';
import { UserListQueryDto } from './dto/user-list-query.dto';
export declare class UserController {
    private readonly userService;
    constructor(userService: UserService);
    findAll(query: UserListQueryDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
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
    assignRole(id: string, roleId: string): Promise<{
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
    revokeRole(id: string, roleId: string): Promise<{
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
