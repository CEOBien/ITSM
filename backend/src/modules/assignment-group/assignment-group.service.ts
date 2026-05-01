import {
  Injectable, NotFoundException, ConflictException, ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import type { CreateAssignmentGroupDto, UpdateAssignmentGroupDto, AddMemberDto } from './dto/assignment-group.dto';

/**
 * AssignmentGroupService — quan ly nhom xu ly ticket
 * Chi admin moi co quyen tao/sua/xoa nhom va quan ly thanh vien
 */
@Injectable()
export class AssignmentGroupService {
  constructor(private readonly prisma: PrismaService) {}

  /** Lay danh sach tat ca nhom (co kem so luong thanh vien) */
  async findAll(includeInactive = false) {
    return this.prisma.assignmentGroup.findMany({
      where: includeInactive ? undefined : { isActive: true },
      include: {
        _count: { select: { members: true, assignedIncidents: true } },
        members: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
          orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  /** Lay chi tiet mot nhom */
  async findOne(id: string) {
    const group = await this.prisma.assignmentGroup.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true, fullName: true, email: true,
                orgUnit: { select: { name: true } },
              },
            },
          },
          orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
        },
        _count: { select: { assignedIncidents: true } },
      },
    });
    if (!group) throw new NotFoundException('Nhóm xử lý không tồn tại');
    return group;
  }

  /** Tao nhom moi */
  async create(dto: CreateAssignmentGroupDto) {
    const existing = await this.prisma.assignmentGroup.findUnique({ where: { code: dto.code } });
    if (existing) throw new ConflictException('Mã nhóm đã tồn tại');

    return this.prisma.assignmentGroup.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase().replace(/\s+/g, '_'),
        description: dto.description,
        email: dto.email,
      },
    });
  }

  /** Cap nhat thong tin nhom */
  async update(id: string, dto: UpdateAssignmentGroupDto) {
    await this.findOne(id);
    return this.prisma.assignmentGroup.update({ where: { id }, data: dto });
  }

  /** Tat hoat dong nhom (khong xoa cung) */
  async deactivate(id: string) {
    await this.findOne(id);
    return this.prisma.assignmentGroup.update({ where: { id }, data: { isActive: false } });
  }

  /** Them thanh vien vao nhom */
  async addMember(groupId: string, dto: AddMemberDto) {
    await this.findOne(groupId);

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException('Người dùng không tồn tại');

    const existing = await this.prisma.assignmentGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId: dto.userId } },
    });
    if (existing) throw new ConflictException('Người dùng đã là thành viên của nhóm');

    return this.prisma.assignmentGroupMember.create({
      data: { groupId, userId: dto.userId, role: dto.role ?? 'MEMBER' },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
  }

  /** Xoa thanh vien khoi nhom */
  async removeMember(groupId: string, userId: string) {
    await this.findOne(groupId);
    const member = await this.prisma.assignmentGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member) throw new NotFoundException('Thành viên không tồn tại trong nhóm');

    await this.prisma.assignmentGroupMember.delete({
      where: { groupId_userId: { groupId, userId } },
    });
  }

  /** Doi role cua thanh vien (MEMBER/LEAD) */
  async updateMemberRole(groupId: string, userId: string, role: string) {
    await this.findOne(groupId);
    return this.prisma.assignmentGroupMember.update({
      where: { groupId_userId: { groupId, userId } },
      data: { role },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
  }

  /**
   * Kiem tra user co phai thanh vien cua nhom duoc phan cong khong.
   * Dung trong IncidentService truoc khi phan cong.
   */
  async assertUserInGroup(groupId: string, userId: string): Promise<void> {
    const member = await this.prisma.assignmentGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member) {
      throw new ForbiddenException('Người dùng không phải thành viên của nhóm xử lý này');
    }
  }

  /** Lay danh sach user co the duoc phan cong (thanh vien cua nhom) */
  async getGroupMembers(groupId: string) {
    return this.prisma.assignmentGroupMember.findMany({
      where: { groupId },
      include: {
        user: { select: { id: true, fullName: true, email: true, isActive: true } },
      },
      orderBy: [{ role: 'asc' }],
    });
  }
}
