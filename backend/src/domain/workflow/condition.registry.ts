import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';

type ConditionFn = (entity: unknown, actorId: string, prisma: PrismaService) => Promise<boolean>;

/**
 * ConditionRegistry — dang ky cac ham dieu kien chuyen trang thai
 * Ten ham duoc luu trong DB (workflow_configs.condition_fn)
 * Khi them nghiep vu moi: chi them vao this.register(), khong sua WorkflowService
 */
@Injectable()
export class ConditionRegistry {
  private readonly logger = new Logger(ConditionRegistry.name);
  private readonly registry = new Map<string, ConditionFn>();

  constructor(private readonly prisma: PrismaService) {
    this.registerAll();
  }

  private registerAll() {
    // Dieu kien: Change da dat du so phieu dong y
    this.register('change.min_approvals_met', async (entity: unknown) => {
      const change = entity as { id: string; typeCode: string };
      const config = await this.prisma.approvalConfig.findFirst({
        where: { entityType: 'CHANGE', changeTypeCode: change.typeCode, isActive: true },
      });
      if (!config || config.autoApprove) return true;

      const approvals = await this.prisma.changeApproval.findMany({
        where: { changeId: change.id },
      });

      const approvedCount = approvals.filter((a) => a.vote === 'APPROVE').length;
      return approvedCount >= config.minApprovals;
    });

    // Dieu kien: Change bi tu choi du phieu
    this.register('change.min_rejections_met', async (entity: unknown) => {
      const change = entity as { id: string; typeCode: string };
      const config = await this.prisma.approvalConfig.findFirst({
        where: { entityType: 'CHANGE', changeTypeCode: change.typeCode, isActive: true },
      });
      if (!config) return false;

      const approvals = await this.prisma.changeApproval.findMany({
        where: { changeId: change.id },
      });

      const rejectedCount = approvals.filter((a) => a.vote === 'REJECT').length;
      return rejectedCount >= config.minRejections;
    });

    // Dieu kien: Incident chua vi pham SLA
    this.register('incident.sla_not_breached', async (entity: unknown) => {
      const incident = entity as { slaResolutionDue: Date | null };
      if (!incident.slaResolutionDue) return true;
      return new Date() <= incident.slaResolutionDue;
    });

    this.logger.log(`Da dang ky ${this.registry.size} condition functions`);
  }

  register(name: string, fn: ConditionFn): void {
    this.registry.set(name, fn);
  }

  /**
   * Chay condition function theo ten
   */
  async evaluate(name: string, entity: unknown, actorId: string): Promise<boolean> {
    const fn = this.registry.get(name);
    if (!fn) {
      throw new InternalServerErrorException(
        `Condition function "${name}" chua duoc dang ky trong ConditionRegistry`,
      );
    }
    return fn(entity, actorId, this.prisma);
  }

  has(name: string): boolean {
    return this.registry.has(name);
  }
}
