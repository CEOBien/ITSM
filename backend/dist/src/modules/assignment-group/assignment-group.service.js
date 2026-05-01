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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssignmentGroupService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
let AssignmentGroupService = class AssignmentGroupService {
    constructor(prisma) {
        this.prisma = prisma;
    }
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
    async findOne(id) {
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
        if (!group)
            throw new common_1.NotFoundException('Nhóm xử lý không tồn tại');
        return group;
    }
    async create(dto) {
        const existing = await this.prisma.assignmentGroup.findUnique({ where: { code: dto.code } });
        if (existing)
            throw new common_1.ConflictException('Mã nhóm đã tồn tại');
        return this.prisma.assignmentGroup.create({
            data: {
                name: dto.name,
                code: dto.code.toUpperCase().replace(/\s+/g, '_'),
                description: dto.description,
                email: dto.email,
            },
        });
    }
    async update(id, dto) {
        await this.findOne(id);
        return this.prisma.assignmentGroup.update({ where: { id }, data: dto });
    }
    async deactivate(id) {
        await this.findOne(id);
        return this.prisma.assignmentGroup.update({ where: { id }, data: { isActive: false } });
    }
    async addMember(groupId, dto) {
        await this.findOne(groupId);
        const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
        if (!user)
            throw new common_1.NotFoundException('Người dùng không tồn tại');
        const existing = await this.prisma.assignmentGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId: dto.userId } },
        });
        if (existing)
            throw new common_1.ConflictException('Người dùng đã là thành viên của nhóm');
        return this.prisma.assignmentGroupMember.create({
            data: { groupId, userId: dto.userId, role: dto.role ?? 'MEMBER' },
            include: { user: { select: { id: true, fullName: true, email: true } } },
        });
    }
    async removeMember(groupId, userId) {
        await this.findOne(groupId);
        const member = await this.prisma.assignmentGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId } },
        });
        if (!member)
            throw new common_1.NotFoundException('Thành viên không tồn tại trong nhóm');
        await this.prisma.assignmentGroupMember.delete({
            where: { groupId_userId: { groupId, userId } },
        });
    }
    async updateMemberRole(groupId, userId, role) {
        await this.findOne(groupId);
        return this.prisma.assignmentGroupMember.update({
            where: { groupId_userId: { groupId, userId } },
            data: { role },
            include: { user: { select: { id: true, fullName: true, email: true } } },
        });
    }
    async assertUserInGroup(groupId, userId) {
        const member = await this.prisma.assignmentGroupMember.findUnique({
            where: { groupId_userId: { groupId, userId } },
        });
        if (!member) {
            throw new common_1.ForbiddenException('Người dùng không phải thành viên của nhóm xử lý này');
        }
    }
    async getGroupMembers(groupId) {
        return this.prisma.assignmentGroupMember.findMany({
            where: { groupId },
            include: {
                user: { select: { id: true, fullName: true, email: true, isActive: true } },
            },
            orderBy: [{ role: 'asc' }],
        });
    }
};
exports.AssignmentGroupService = AssignmentGroupService;
exports.AssignmentGroupService = AssignmentGroupService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AssignmentGroupService);
//# sourceMappingURL=assignment-group.service.js.map