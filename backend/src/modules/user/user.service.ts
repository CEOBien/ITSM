import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { PermissionService } from '../../domain/permission/permission.service';
import { PaginationDto, createPaginatedResult } from '../../common/dto/pagination.dto';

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
  password?: string; // khi admin dat lai mat khau
}

/**
 * UserService — quan ly nguoi dung va phan quyen
 */
@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionService: PermissionService,
  ) {}

  async findAll(pagination: PaginationDto, search?: string) {
    const { page, pageSize } = pagination;
    const where = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { fullName: { contains: search, mode: 'insensitive' as const } },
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

    return createPaginatedResult(data, total, page, pageSize);
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, fullName: true, phone: true,
        isActive: true, lastLoginAt: true, createdAt: true,
        orgUnit: { select: { id: true, name: true, code: true } },
        userRoles: { include: { role: { select: { id: true, code: true, name: true } } } },
      },
    });

    if (!user) throw new NotFoundException('Người dùng không tồn tại');
    return user;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email đã tồn tại trong hệ thống');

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

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);
    const { password, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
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

  async assignRole(userId: string, roleId: string) {
    await this.findOne(userId);
    await this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    });
    await this.permissionService.invalidateUserCache(userId);
    return this.findOne(userId);
  }

  async revokeRole(userId: string, roleId: string) {
    await this.findOne(userId);
    await this.prisma.userRole.deleteMany({ where: { userId, roleId } });
    await this.permissionService.invalidateUserCache(userId);
    return this.findOne(userId);
  }
}
