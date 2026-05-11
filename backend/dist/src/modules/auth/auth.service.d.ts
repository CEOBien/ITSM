import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { PermissionService } from '../../domain/permission/permission.service';
import type { LoginDto, AuthResponseDto } from './dto/login.dto';
export interface JwtPayload {
    sub: string;
    email: string;
    fullName: string;
    orgUnitId: string | null;
}
export declare class AuthService {
    private readonly prisma;
    private readonly jwt;
    private readonly config;
    private readonly permissionService;
    private readonly logger;
    constructor(prisma: PrismaService, jwt: JwtService, config: ConfigService, permissionService: PermissionService);
    login(dto: LoginDto): Promise<AuthResponseDto>;
    refresh(refreshToken: string): Promise<{
        accessToken: string;
    }>;
    getMe(userId: string): Promise<{
        id: string;
        email: string;
        fullName: string;
        phone: string | null;
        orgUnit: {
            id: string;
            name: string;
            code: string;
            level: number;
        } | null;
        roles: {
            id: string;
            name: string;
            code: string;
        }[];
        permissions: string[];
    }>;
    validatePayload(payload: JwtPayload): Promise<{
        id: string;
        email: string;
        fullName: string;
        orgUnitId: string | null;
    } | null>;
}
