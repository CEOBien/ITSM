import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';
import type { ApprovalConfig } from '@prisma/client';

export type ApprovalResult = 'APPROVED' | 'REJECTED' | 'PENDING';

/**
 * ApprovalService — tinh ket qua vote CAB theo config trong DB
 * Khong hardcode "can 3/5 phieu" hay "EMERGENCY chi can 1 phieu"
 */
@Injectable()
export class ApprovalService {
  private readonly logger = new Logger(ApprovalService.name);
  private readonly CACHE_TTL = 600;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /**
   * Lay approval config theo loai change
   */
  async getPolicy(entityType: string, changeTypeCode: string): Promise<ApprovalConfig> {
    const cacheKey = `approval_config:${entityType}:${changeTypeCode}`;
    const cached = await this.cache.get<ApprovalConfig>(cacheKey);
    if (cached) return cached;

    const config = await this.prisma.approvalConfig.findFirst({
      where: { entityType, changeTypeCode, isActive: true },
    });

    if (!config) {
      throw new NotFoundException(
        `Không có cấu hình phê duyệt cho ${entityType}:${changeTypeCode}`,
      );
    }

    await this.cache.set(cacheKey, config, this.CACHE_TTL);
    return config;
  }

  /**
   * Kiem tra ket qua vote sau moi lan CAB member vote.
   * Ket qua phu thuoc policy, khong fix cung con so.
   */
  async evaluateVotes(changeId: string): Promise<ApprovalResult> {
    const change = await this.prisma.change.findUnique({
      where: { id: changeId },
      include: { approvals: true },
    });

    if (!change) throw new NotFoundException(`Change ${changeId} không tồn tại`);

    const policy = await this.getPolicy('CHANGE', change.typeCode);

    // STANDARD: tu dong approve
    if (policy.autoApprove) return 'APPROVED';

    const approvedCount = change.approvals.filter((a) => a.vote === 'APPROVE').length;
    const rejectedCount = change.approvals.filter((a) => a.vote === 'REJECT').length;

    if (approvedCount >= policy.minApprovals) return 'APPROVED';
    if (rejectedCount >= policy.minRejections) return 'REJECTED';

    // Kiem tra timeout
    if (policy.timeoutHours && policy.timeoutAction && change.submittedAt) {
      const deadline = new Date(
        change.submittedAt.getTime() + policy.timeoutHours * 3_600_000,
      );
      if (new Date() > deadline) {
        return policy.timeoutAction as ApprovalResult;
      }
    }

    return 'PENDING';
  }

  /**
   * Xoa cache khi admin cap nhat approval config
   */
  async invalidateCache(entityType: string, changeTypeCode: string): Promise<void> {
    await this.cache.del(`approval_config:${entityType}:${changeTypeCode}`);
  }
}
