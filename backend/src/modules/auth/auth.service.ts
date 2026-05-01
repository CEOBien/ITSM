import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { PermissionService } from '../../domain/permission/permission.service';
import type { LoginDto, AuthResponseDto } from './dto/login.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  orgUnitId: string | null;
}

/**
 * AuthService — xử lý đăng nhập, tạo JWT token
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly permissionService: PermissionService,
  ) {}

  /**
   * Xác thực user bằng email/password, trả về JWT tokens
   */
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'AUTH_001',
        message: 'Email hoặc mật khẩu không đúng',
      });
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException({
        code: 'AUTH_001',
        message: 'Email hoặc mật khẩu không đúng',
      });
    }

    // Cập nhật lần đăng nhập cuối
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload: JwtPayload = {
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

  /**
   * Làm mới access token bằng refresh token
   */
  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = this.jwt.verify<JwtPayload>(refreshToken, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub, isActive: true },
      });

      if (!user) {
        throw new UnauthorizedException('Tài khoản không hợp lệ');
      }

      const newPayload: JwtPayload = {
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
    } catch {
      throw new UnauthorizedException({
        code: 'AUTH_001',
        message: 'Refresh token không hợp lệ hoặc đã hết hạn',
      });
    }
  }

  /**
   * Lấy thông tin user đang đăng nhập (kèm permissions)
   */
  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        orgUnit: { select: { id: true, name: true, code: true, level: true } },
        userRoles: {
          include: { role: { select: { id: true, code: true, name: true } } },
        },
      },
    });

    if (!user) throw new UnauthorizedException('Tài khoản không tồn tại');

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

  /**
   * Validate JWT payload — được gọi bởi JwtStrategy
   */
  async validatePayload(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub, isActive: true },
      select: { id: true, email: true, fullName: true, orgUnitId: true },
    });
    return user;
  }
}
