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
var SlaProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlaProcessor = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const system_config_service_1 = require("../../domain/config/system-config.service");
let SlaProcessor = SlaProcessor_1 = class SlaProcessor {
    constructor(prisma, systemConfig, eventEmitter) {
        this.prisma = prisma;
        this.systemConfig = systemConfig;
        this.eventEmitter = eventEmitter;
        this.logger = new common_1.Logger(SlaProcessor_1.name);
    }
    async handleSlaCheck() {
        this.logger.debug('Bắt đầu kiểm tra SLA...');
        await this.checkWarnings();
        await this.checkBreaches();
        await this.autoCloseResolved();
        this.logger.debug('Hoàn thành kiểm tra SLA');
    }
    async checkWarnings() {
        const warningWindow = new Date(Date.now() + 30 * 60_000);
        const atRisk = await this.prisma.incident.findMany({
            where: {
                status: { notIn: ['RESOLVED', 'CLOSED'] },
                slaResolutionDue: { lte: warningWindow, gt: new Date() },
                slaWarningAckAt: null,
            },
            select: {
                id: true, ticketNo: true, title: true,
                assignedUserId: true, assignedGroupId: true,
                slaResolutionDue: true, priorityCode: true,
            },
        });
        for (const incident of atRisk) {
            const minutesRemaining = incident.slaResolutionDue
                ? Math.floor((incident.slaResolutionDue.getTime() - Date.now()) / 60_000)
                : 0;
            this.eventEmitter.emit('incident.sla.warning', {
                incidentId: incident.id,
                ticketNo: incident.ticketNo,
                title: incident.title,
                minutesRemaining,
                assignedUserId: incident.assignedUserId,
                assignedGroupId: incident.assignedGroupId,
            });
            await this.prisma.incident.update({
                where: { id: incident.id },
                data: { slaWarningAckAt: new Date() },
            });
        }
        if (atRisk.length > 0) {
            this.logger.warn(`${atRisk.length} ticket sắp vi phạm SLA`);
        }
    }
    async checkBreaches() {
        const breached = await this.prisma.incident.findMany({
            where: {
                status: { notIn: ['RESOLVED', 'CLOSED'] },
                slaResolutionDue: { lt: new Date() },
                slaBreachedAt: null,
            },
            select: {
                id: true, ticketNo: true, title: true,
                assignedUserId: true, assignedGroupId: true, status: true,
            },
        });
        for (const incident of breached) {
            this.eventEmitter.emit('incident.sla.breached', {
                incidentId: incident.id,
                ticketNo: incident.ticketNo,
                title: incident.title,
                assignedGroupId: incident.assignedGroupId,
            });
            await this.prisma.$transaction(async (tx) => {
                await tx.incident.update({
                    where: { id: incident.id },
                    data: {
                        slaBreachedAt: new Date(),
                        status: incident.status === 'NEW' || incident.status === 'IN_PROGRESS'
                            ? 'ESCALATED'
                            : incident.status,
                    },
                });
                await tx.auditLog.create({
                    data: {
                        entityType: 'INCIDENT',
                        entityId: incident.id,
                        action: 'SLA_BREACHED',
                        newValue: { reason: 'Vi phạm SLA, tự động leo thang' },
                    },
                });
            });
        }
        if (breached.length > 0) {
            this.logger.warn(`${breached.length} ticket vi phạm SLA, đã tự động leo thang`);
        }
    }
    async autoCloseResolved() {
        const autoCloseHours = await this.systemConfig.getNumber('AUTO_CLOSE_AFTER_HOURS', 24);
        const threshold = new Date(Date.now() - autoCloseHours * 3_600_000);
        const toClose = await this.prisma.incident.findMany({
            where: {
                status: 'RESOLVED',
                resolvedAt: { lt: threshold },
            },
            select: { id: true, ticketNo: true },
        });
        for (const incident of toClose) {
            await this.prisma.$transaction(async (tx) => {
                await tx.incident.update({
                    where: { id: incident.id },
                    data: { status: 'CLOSED', closedAt: new Date() },
                });
                await tx.auditLog.create({
                    data: {
                        entityType: 'INCIDENT',
                        entityId: incident.id,
                        action: 'STATUS_CHANGED',
                        oldValue: { status: 'RESOLVED' },
                        newValue: { status: 'CLOSED', reason: `Tự động đóng sau ${autoCloseHours}h` },
                    },
                });
            });
            this.logger.log(`Tự động đóng ticket ${incident.ticketNo}`);
        }
    }
};
exports.SlaProcessor = SlaProcessor;
exports.SlaProcessor = SlaProcessor = SlaProcessor_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        system_config_service_1.SystemConfigService,
        event_emitter_1.EventEmitter2])
], SlaProcessor);
//# sourceMappingURL=sla.processor.js.map