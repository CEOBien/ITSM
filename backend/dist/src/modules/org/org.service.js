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
exports.OrgService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
let OrgService = class OrgService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAll() {
        return this.prisma.orgUnit.findMany({
            where: { isActive: true },
            orderBy: [{ level: 'asc' }, { name: 'asc' }],
            include: {
                children: {
                    where: { isActive: true },
                    orderBy: { name: 'asc' },
                },
            },
        });
    }
    async findOne(id) {
        const unit = await this.prisma.orgUnit.findUnique({
            where: { id },
            include: {
                parent: true,
                children: { where: { isActive: true } },
                users: {
                    where: { isActive: true },
                    select: { id: true, fullName: true, email: true },
                },
            },
        });
        if (!unit)
            throw new common_1.NotFoundException('Don vi to chuc khong ton tai');
        return unit;
    }
    async getTree() {
        const all = await this.prisma.orgUnit.findMany({
            where: { isActive: true },
            orderBy: [{ level: 'asc' }, { name: 'asc' }],
        });
        const map = new Map(all.map((u) => [u.id, { ...u, children: [] }]));
        const roots = [];
        for (const unit of map.values()) {
            if (unit.parentId) {
                const parent = map.get(unit.parentId);
                if (parent) {
                    parent.children.push(unit);
                }
            }
            else {
                roots.push(unit);
            }
        }
        return roots;
    }
};
exports.OrgService = OrgService;
exports.OrgService = OrgService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OrgService);
//# sourceMappingURL=org.service.js.map