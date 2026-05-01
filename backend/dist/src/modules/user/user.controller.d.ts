import { UserService, CreateUserDto, UpdateUserDto } from './user.service';
import { UserListQueryDto } from './dto/user-list-query.dto';
export declare class UserController {
    private readonly userService;
    constructor(userService: UserService);
    findAll(query: UserListQueryDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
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
    assignRole(id: string, roleId: string): Promise<{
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
    revokeRole(id: string, roleId: string): Promise<{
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
