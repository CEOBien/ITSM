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
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const bcrypt = require("bcryptjs");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const permission_service_1 = require("../../domain/permission/permission.service");
let AuthService = AuthService_1 = class AuthService {
    constructor(prisma, jwt, config, permissionService) {
        this.prisma = prisma;
        this.jwt = jwt;
        this.config = config;
        this.permissionService = permissionService;
        this.logger = new common_1.Logger(AuthService_1.name);
    }
    async login(dto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });
        if (!user || !user.isActive) {
            throw new common_1.UnauthorizedException({
                code: 'AUTH_001',
                message: 'Email hoặc mật khẩu không đúng',
            });
        }
        const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException({
                code: 'AUTH_001',
                message: 'Email hoặc mật khẩu không đúng',
            });
        }
        await this.prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });
        const payload = {
            sub: user.id,
            email: user.email,
            fullName: user.fullName,
            orgUnitId: user.orgUnitId,
        };
        const accessToken = this.jwt.sign(payload, {
            expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
        });
        const refreshToken = this.jwt.sign(payload, {
            secret: this.config.get('JWT_REFRESH_SECRET'),
            expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
        });
        const permissions = await this.permissionService.getUserPermissions(user.id);
        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                orgUnitId: user.orgUnitId,
                permissions: Array.from(permissions),
            },
        };
    }
    async refresh(refreshToken) {
        try {
            const payload = this.jwt.verify(refreshToken, {
                secret: this.config.get('JWT_REFRESH_SECRET'),
            });
            const user = await this.prisma.user.findUnique({
                where: { id: payload.sub, isActive: true },
            });
            if (!user) {
                throw new common_1.UnauthorizedException('Tài khoản không hợp lệ');
            }
            const newPayload = {
                sub: user.id,
                email: user.email,
                fullName: user.fullName,
                orgUnitId: user.orgUnitId,
            };
            return {
                accessToken: this.jwt.sign(newPayload, {
                    expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
                }),
            };
        }
        catch {
            throw new common_1.UnauthorizedException({
                code: 'AUTH_001',
                message: 'Refresh token không hợp lệ hoặc đã hết hạn',
            });
        }
    }
    async getMe(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: {
                orgUnit: { select: { id: true, name: true, code: true, level: true } },
                userRoles: {
                    include: { role: { select: { id: true, code: true, name: true } } },
                },
            },
        });
        if (!user)
            throw new common_1.UnauthorizedException('Tài khoản không tồn tại');
        const permissions = await this.permissionService.getUserPermissions(userId);
        return {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            phone: user.phone,
            orgUnit: user.orgUnit,
            roles: user.userRoles.map((ur) => ur.role),
            permissions: Array.from(permissions),
        };
    }
    async validatePayload(payload) {
        const user = await this.prisma.user.findUnique({
            where: { id: payload.sub, isActive: true },
            select: { id: true, email: true, fullName: true, orgUnitId: true },
        });
        return user;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        config_1.ConfigService,
        permission_service_1.PermissionService])
], AuthService);
//# sourceMappingURL=auth.service.js.map