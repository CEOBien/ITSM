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
var UserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = require("bcryptjs");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const permission_service_1 = require("../../domain/permission/permission.service");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
let UserService = UserService_1 = class UserService {
    constructor(prisma, permissionService) {
        this.prisma = prisma;
        this.permissionService = permissionService;
        this.logger = new common_1.Logger(UserService_1.name);
    }
    async findAll(pagination, search) {
        const { page, pageSize } = pagination;
        const where = search
            ? {
                OR: [
                    { email: { contains: search, mode: 'insensitive' } },
                    { fullName: { contains: search, mode: 'insensitive' } },
                ],
            }
            : {};
        const [data, total] = await Promise.all([
            this.prisma.user.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true, email: true, fullName: true, phone: true,
                    isActive: true, lastLoginAt: true, createdAt: true,
                    orgUnit: { select: { id: true, name: true } },
                    userRoles: { include: { role: { select: { id: true, code: true, name: true } } } },
                },
            }),
            this.prisma.user.count({ where }),
        ]);
        return (0, pagination_dto_1.createPaginatedResult)(data, total, page, pageSize);
    }
    async findOne(id) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            select: {
                id: true, email: true, fullName: true, phone: true,
                isActive: true, lastLoginAt: true, createdAt: true,
                orgUnit: { select: { id: true, name: true, code: true } },
                userRoles: { include: { role: { select: { id: true, code: true, name: true } } } },
            },
        });
        if (!user)
            throw new common_1.NotFoundException('Nguoi dung khong ton tai');
        return user;
    }
    async create(dto) {
        const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
        if (existing)
            throw new common_1.ConflictException('Email da ton tai trong he thong');
        const passwordHash = await bcrypt.hash(dto.password, 12);
        const user = await this.prisma.user.create({
            data: {
                email: dto.email.toLowerCase().trim(),
                fullName: dto.fullName,
                passwordHash,
                phone: dto.phone,
                orgUnitId: dto.orgUnitId ?? null,
            },
        });
        if (dto.roleIds?.length) {
            await this.prisma.userRole.createMany({
                data: dto.roleIds.map((roleId) => ({ userId: user.id, roleId })),
                skipDuplicates: true,
            });
        }
        return this.findOne(user.id);
    }
    async update(id, dto) {
        await this.findOne(id);
        const { password, ...rest } = dto;
        const data = { ...rest };
        if (password) {
            data['passwordHash'] = await bcrypt.hash(password, 12);
        }
        const updated = await this.prisma.user.update({
            where: { id },
            data,
            select: {
                id: true, email: true, fullName: true, phone: true, isActive: true,
                orgUnit: { select: { id: true, name: true } },
            },
        });
        await this.permissionService.invalidateUserCache(id);
        return updated;
    }
    async assignRole(userId, roleId) {
        await this.findOne(userId);
        await this.prisma.userRole.upsert({
            where: { userId_roleId: { userId, roleId } },
            update: {},
            create: { userId, roleId },
        });
        await this.permissionService.invalidateUserCache(userId);
        return this.findOne(userId);
    }
    async revokeRole(userId, roleId) {
        await this.findOne(userId);
        await this.prisma.userRole.deleteMany({ where: { userId, roleId } });
        await this.permissionService.invalidateUserCache(userId);
        return this.findOne(userId);
    }
};
exports.UserService = UserService;
exports.UserService = UserService = UserService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        permission_service_1.PermissionService])
], UserService);
//# sourceMappingURL=user.service.js.map