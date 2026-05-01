import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';

/**
 * OrgService — quan ly don vi to chuc
 */
@Injectable()
export class OrgService {
  constructor(private readonly prisma: PrismaService) {}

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

  async findOne(id: string) {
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

    if (!unit) throw new NotFoundException('Don vi to chuc khong ton tai');
    return unit;
  }

  /** Lay cay org units cau truc phan cap */
  async getTree() {
    const all = await this.prisma.orgUnit.findMany({
      where: { isActive: true },
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
    });

    // Xay dung cay tu flat list
    const map = new Map(all.map((u) => [u.id, { ...u, children: [] as typeof all }]));
    const roots: typeof all = [];

    for (const unit of map.values()) {
      if (unit.parentId) {
        const parent = map.get(unit.parentId);
        if (parent) {
          parent.children.push(unit);
        }
      } else {
        roots.push(unit);
      }
    }

    return roots;
  }
}
