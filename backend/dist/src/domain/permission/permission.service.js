"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PermissionService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const cache_service_1 = require("../../infra/redis/cache.service");
let PermissionService = PermissionService_1 = class PermissionService {
    constructor(prisma, cache) {
        this.prisma = prisma;
        this.cache = cache;
        this.logger = new common_1.Logger(PermissionService_1.name);
        this.CACHE_TTL = 300;
    }
    async getUserPermissions(userId) {
        const cacheKey = `permissions:${userId}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return new Set(cached);
        const userRoles = await this.prisma.userRole.findMany({
            where: {
                userId,
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            include: {
                role: {
                    include: {
                        rolePermissions: {
                            include: { permission: true },
                        },
                    },
                },
            },
        });
        const permissions = userRoles
            .flatMap((ur) => ur.role.rolePermissions)
            .map((rp) => `${rp.permission.resource}:${rp.permission.action}:${rp.permission.scope}`);
        await this.cache.set(cacheKey, permissions, this.CACHE_TTL);
        return new Set(permissions);
    }
    async getUserRoleIds(userId) {
        const cacheKey = `role_ids:${userId}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const userRoles = await this.prisma.userRole.findMany({
            where: {
                userId,
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            select: { roleId: true },
        });
        const roleIds = userRoles.map((ur) => ur.roleId);
        await this.cache.set(cacheKey, roleIds, this.CACHE_TTL);
        return roleIds;
    }
    async can(userId, resource, action, context) {
        const permissions = await this.getUserPermissions(userId);
        if (permissions.has(`${resource}:${action}:all`))
            return true;
        if (context?.groupId && context?.userGroupIds) {
            if (permissions.has(`${resource}:${action}:group`) &&
                context.userGroupIds.includes(context.groupId)) {
                return true;
            }
        }
        if (context?.ownerId) {
            if (permissions.has(`${resource}:${action}:own`) &&
                context.ownerId === userId) {
                return true;
            }
        }
        return false;
    }
    async hasPermission(userId, permissionKey) {
        const permissions = await this.getUserPermissions(userId);
        return permissions.has(permissionKey);
    }
    async invalidateUserCache(userId) {
        await this.cache.del(`permissions:${userId}`);
        await this.cache.del(`role_ids:${userId}`);
        this.logger.log(`Đã xoá cache permission của user: ${userId}`);
    }
};
exports.PermissionService = PermissionService;
exports.PermissionService = PermissionService = PermissionService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        cache_service_1.CacheService])
], PermissionService);
//# sourceMappingURL=permission.service.js.map