import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SlaDomainService } from './sla-domain.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { CacheService } from '../../infra/redis/cache.service';

const mockPrisma = {
  slaRule: {
    findFirst: jest.fn(),
  },
};

const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
};

describe('SlaDomainService', () => {
  let service: SlaDomainService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SlaDomainService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
      ],
    }).compile();

    service = module.get<SlaDomainService>(SlaDomainService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const buildRule = (overrides: Record<string, unknown> = {}) => ({
    id: 'rule-1',
    entityType: 'INCIDENT',
    priorityCode: 'P1',
    responseMinutes: 30,
    resolutionMinutes: 240,
    escalateAfterMinutes: 300,
    warningThresholdPct: 80,
    businessHoursOnly: false,
    workStartHour: 8,
    workEndHour: 17,
    workDays: '1,2,3,4,5',
    isActive: true,
    updatedAt: new Date(),
    ...overrides,
  });

  // ─── getRuleByPriority ────────────────────────────────────────

  describe('getRuleByPriority', () => {
    it('phai tra ve rule tu cache khi co cache', async () => {
      // Arrange
      const rule = buildRule();
      mockCache.get.mockResolvedValue(rule);

      // Act
      const result = await service.getRuleByPriority('INCIDENT', 'P1');

      // Assert
      expect(result).toBe(rule);
      expect(mockPrisma.slaRule.findFirst).not.toHaveBeenCalled();
    });

    it('phai doc tu DB, luu cache va tra ve rule khi cache miss', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      const rule = buildRule();
      mockPrisma.slaRule.findFirst.mockResolvedValue(rule);

      // Act
      const result = await service.getRuleByPriority('INCIDENT', 'P1');

      // Assert
      expect(result).toEqual(rule);
      expect(mockCache.set).toHaveBeenCalledWith('sla_rule:INCIDENT:P1', rule, 600);
    });

    it('phai throw NotFoundException khi khong co rule cho priority do', async () => {
      // Arrange
      mockCache.get.mockResolvedValue(null);
      mockPrisma.slaRule.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getRuleByPriority('INCIDENT', 'P999')).rejects.toThrow(NotFoundException);
    });
  });

  // ─── calculateDueDates ────────────────────────────────────────

  describe('calculateDueDates', () => {
    it('phai tinh dung due date khi businessHoursOnly = false (tinh theo thoi gian thuc)', async () => {
      // Arrange
      const rule = buildRule({ responseMinutes: 30, resolutionMinutes: 240, businessHoursOnly: false });
      mockCache.get.mockResolvedValue(rule);
      const from = new Date('2026-04-06T08:00:00.000Z');

      // Act
      const { responseDue, resolutionDue } = await service.calculateDueDates('INCIDENT', 'P1', from);

      // Assert
      expect(responseDue.getTime()).toBe(from.getTime() + 30 * 60_000);
      expect(resolutionDue.getTime()).toBe(from.getTime() + 240 * 60_000);
    });

    it('phai dung addWorkingMinutes khi businessHoursOnly = true', async () => {
      // Arrange — Thu 2 2026-04-06 08:00, resolution 480 phut = 8 gio lam viec = 16:00 cung ngay
      const rule = buildRule({
        responseMinutes: 60,
        resolutionMinutes: 480,
        businessHoursOnly: true,
        workStartHour: 8,
        workEndHour: 17,
        workDays: '1,2,3,4,5',
      });
      mockCache.get.mockResolvedValue(rule);

      const from = new Date(2026, 3, 6, 8, 0, 0); // Thu 2 2026-04-06 08:00 local time

      // Act
      const { resolutionDue } = await service.calculateDueDates('INCIDENT', 'P1', from);

      // Assert — 480 phut lam viec tu 8h = 16h cung ngay
      expect(resolutionDue.getDate()).toBe(6);
      expect(resolutionDue.getHours()).toBe(16);
    });

    it('phai sang ngay Thu 3 khi het gio lam viec Thu 2', async () => {
      // Arrange — Thu 2 16:30, chi con 30 phut lam viec. Resolution = 120 phut:
      // 30 phut hom nay (het luc 17:00) + 90 phut Thu 3 (tu 8h) = 9:30 Thu 3
      const rule = buildRule({
        responseMinutes: 30,
        resolutionMinutes: 120,
        businessHoursOnly: true,
        workStartHour: 8,
        workEndHour: 17,
        workDays: '1,2,3,4,5',
      });
      mockCache.get.mockResolvedValue(rule);

      const from = new Date(2026, 3, 6, 16, 30, 0); // Thu 2 2026-04-06 16:30

      // Act
      const { resolutionDue } = await service.calculateDueDates('INCIDENT', 'P1', from);

      // Assert — phai la Thu 3 (ngay 7)
      expect(resolutionDue.getDate()).toBe(7);
      expect(resolutionDue.getHours()).toBe(9);
      expect(resolutionDue.getMinutes()).toBe(30);
    });

    it('phai bo qua cuoi tuan khi businessHoursOnly = true', async () => {
      // Arrange — Thu 6 2026-04-10 16:00, chi con 1h lam viec. Resolution = 120 phut:
      // 60 phut hom nay (het 17h Thu 6) + 60 phut dau tuan sau (Thu 2 8h-9h)
      const rule = buildRule({
        responseMinutes: 30,
        resolutionMinutes: 120,
        businessHoursOnly: true,
        workStartHour: 8,
        workEndHour: 17,
        workDays: '1,2,3,4,5',
      });
      mockCache.get.mockResolvedValue(rule);

      const from = new Date(2026, 3, 10, 16, 0, 0); // Thu 6 2026-04-10 16:00

      // Act
      const { resolutionDue } = await service.calculateDueDates('INCIDENT', 'P1', from);

      // Assert — phai la Thu 2 (ngay 13, tuan sau)
      expect(resolutionDue.getDay()).toBe(1); // Thu 2
      expect(resolutionDue.getHours()).toBe(9);
    });
  });

  // ─── calculateWarningTime ─────────────────────────────────────

  describe('calculateWarningTime', () => {
    it('phai tinh thoi diem canh bao dua tren warningThresholdPct', async () => {
      // Arrange — resolutionMinutes = 240, warningThresholdPct = 80
      // Warning tai 80% cua 240 phut = 192 phut tu dau
      // => canh bao truoc deadline = (100-80)% * 240 = 48 phut
      const rule = buildRule({ resolutionMinutes: 240, warningThresholdPct: 80 });
      mockCache.get.mockResolvedValue(rule);

      const slaResolutionDue = new Date(Date.now() + 240 * 60_000);

      // Act
      const warningTime = await service.calculateWarningTime('INCIDENT', 'P1', slaResolutionDue);

      // Assert — warningTime = slaResolutionDue - 48 phut
      const expectedMs = slaResolutionDue.getTime() - 48 * 60_000;
      expect(Math.abs(warningTime.getTime() - expectedMs)).toBeLessThan(100);
    });

    it('phai canh bao som hon khi warningThresholdPct nho hon', async () => {
      // Arrange — warningThresholdPct = 50 => canh bao truoc 50% thoi gian
      const rule = buildRule({ resolutionMinutes: 200, warningThresholdPct: 50 });
      mockCache.get.mockResolvedValue(rule);

      const slaResolutionDue = new Date(Date.now() + 200 * 60_000);

      // Act
      const warningTime = await service.calculateWarningTime('INCIDENT', 'P1', slaResolutionDue);

      // Assert — canh bao truoc 100 phut
      const expectedMs = slaResolutionDue.getTime() - 100 * 60_000;
      expect(Math.abs(warningTime.getTime() - expectedMs)).toBeLessThan(100);
    });
  });

  // ─── invalidateCache ──────────────────────────────────────────

  describe('invalidateCache', () => {
    it('phai xoa dung cache key', async () => {
      // Act
      await service.invalidateCache('INCIDENT', 'P1');

      // Assert
      expect(mockCache.del).toHaveBeenCalledWith('sla_rule:INCIDENT:P1');
    });
  });
});
