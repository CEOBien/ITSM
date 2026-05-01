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
var NotificationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const event_emitter_1 = require("@nestjs/event-emitter");
const prisma_service_1 = require("../../infra/prisma/prisma.service");
const mail_service_1 = require("../../infra/mail/mail.service");
const events_gateway_1 = require("../../infra/websocket/events.gateway");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
const mail_html_layout_util_1 = require("./mail-html-layout.util");
let NotificationService = NotificationService_1 = class NotificationService {
    constructor(prisma, mail, wsGateway, config) {
        this.prisma = prisma;
        this.mail = mail;
        this.wsGateway = wsGateway;
        this.config = config;
        this.logger = new common_1.Logger(NotificationService_1.name);
    }
    async getUserNotifications(userId, pagination) {
        const { page, pageSize } = pagination;
        const [data, total] = await Promise.all([
            this.prisma.notification.findMany({
                where: { userId },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.notification.count({ where: { userId } }),
        ]);
        return (0, pagination_dto_1.createPaginatedResult)(data, total, page, pageSize);
    }
    async markAsRead(id, userId) {
        return this.prisma.notification.updateMany({
            where: { id, userId },
            data: { isRead: true, readAt: new Date() },
        });
    }
    async markAllAsRead(userId) {
        return this.prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true, readAt: new Date() },
        });
    }
    async getUnreadCount(userId) {
        return this.prisma.notification.count({ where: { userId, isRead: false } });
    }
    async sendToUser(params) {
        const notification = await this.prisma.notification.create({
            data: {
                userId: params.userId,
                title: params.title,
                body: params.body,
                channel: params.channel,
                eventCode: params.eventCode,
                entityType: params.entityType,
                entityId: params.entityId,
            },
        });
        if (params.channel === 'IN_APP') {
            this.wsGateway.sendToUser(params.userId, 'notification', notification);
        }
        return notification;
    }
    async handleIncidentCreated(payload) {
        const { incident, actorId } = payload;
        if (!incident.assignedGroupId) {
            this.logger.debug(`incident.created: bo qua thong bao — ticket ${incident.ticketNo} chua gan nhom xu ly`);
            return;
        }
        try {
            const group = await this.prisma.assignmentGroup.findUnique({
                where: { id: incident.assignedGroupId, isActive: true },
                select: { id: true, name: true, email: true },
            });
            if (!group) {
                this.logger.warn(`incident.created: khong tim thay nhom ${incident.assignedGroupId}`);
                return;
            }
            const members = await this.prisma.assignmentGroupMember.findMany({
                where: { groupId: group.id },
                include: {
                    user: { select: { id: true, email: true, fullName: true, isActive: true } },
                },
            });
            const frontendUrl = this.config.get('FRONTEND_URL', 'http://localhost:3000').replace(/\/$/, '');
            const detailUrl = `${frontendUrl}/incidents/${incident.id}`;
            const title = `Phiếu mới: ${incident.ticketNo}`;
            const creatorLabel = incident.creator?.fullName?.trim() || 'Người báo cáo';
            const bodyLine = `Sự cố "${incident.title}" vừa được tạo — nhóm ${group.name} — ưu tiên ${incident.priorityCode}. Người báo cáo: ${creatorLabel}.`;
            let memberNotified = 0;
            for (const m of members) {
                if (!m.user.isActive)
                    continue;
                if (m.userId === actorId)
                    continue;
                await this.sendToUser({
                    userId: m.user.id,
                    title,
                    body: bodyLine,
                    channel: 'IN_APP',
                    eventCode: 'INCIDENT_CREATED',
                    entityType: 'INCIDENT',
                    entityId: incident.id,
                });
                memberNotified++;
                if (m.user.email) {
                    await this.mail
                        .send({
                        to: m.user.email,
                        subject: title,
                        html: this.buildNewIncidentEmailHtml({
                            ticketNo: incident.ticketNo,
                            incidentTitle: incident.title,
                            groupName: group.name,
                            priorityCode: incident.priorityCode,
                            creatorName: creatorLabel,
                            detailUrl,
                        }),
                    })
                        .catch((e) => this.logger.warn(`Khong gui email ticket moi cho ${m.user.email}: ${e.message}`));
                }
            }
            const groupMail = group.email?.trim();
            if (groupMail) {
                await this.mail
                    .send({
                    to: groupMail,
                    subject: title,
                    html: this.buildNewIncidentEmailHtml({
                        ticketNo: incident.ticketNo,
                        incidentTitle: incident.title,
                        groupName: group.name,
                        priorityCode: incident.priorityCode,
                        creatorName: creatorLabel,
                        detailUrl,
                    }),
                })
                    .catch((e) => this.logger.warn(`Khong gui email hop thu nhom ${groupMail}: ${e.message}`));
            }
            this.logger.log(`incident.created: da thong bao ${memberNotified} thanh vien + hop thu nhom=${Boolean(groupMail)} — ${incident.ticketNo}`);
        }
        catch (error) {
            this.logger.error('Loi xu ly incident.created (thong bao nhom):', error);
        }
    }
    async handleIncidentTransitioned(payload) {
        if (!payload.notifyEventKey)
            return;
        try {
            await this.processNotificationRules(payload.notifyEventKey, {
                ticket_no: payload.incident.ticketNo,
                title: payload.incident.title,
                from_status: payload.fromStatus,
                to_status: payload.toStatus,
                entity_type: 'INCIDENT',
                entity_id: payload.incident.id,
            });
        }
        catch (error) {
            this.logger.error('Loi gui thong bao incident transitioned:', error);
        }
    }
    async handleChangeSubmitted(payload) {
        try {
            await this.processNotificationRules(payload.eventKey, {
                cr_no: payload.change.crNo,
                title: payload.change.title,
                entity_type: 'CHANGE',
                entity_id: payload.change.id,
            });
        }
        catch (error) {
            this.logger.error('Loi gui thong bao change submitted:', error);
        }
    }
    async handleChangeVoteCompleted(payload) {
        try {
            await this.processNotificationRules(payload.eventKey, {
                cr_no: payload.change.crNo,
                title: payload.change.title,
                entity_type: 'CHANGE',
                entity_id: payload.change.id,
                result: payload.result,
            });
        }
        catch (error) {
            this.logger.error('Loi gui thong bao change vote:', error);
        }
    }
    async handleIncidentSlaWarning(payload) {
        try {
            const title = `⚠️ Cảnh báo SLA: ${payload.ticketNo}`;
            const body = `Ticket "${payload.title}" còn ${payload.minutesRemaining} phút trước khi vi phạm SLA. Vui lòng xử lý ngay.`;
            const recipients = await this.collectSlaRecipients(payload.assignedUserId, payload.assignedGroupId, 'incident:escalate:all');
            for (const recipient of recipients) {
                await this.sendToUser({
                    userId: recipient.id,
                    title,
                    body,
                    channel: 'IN_APP',
                    eventCode: 'INCIDENT_SLA_WARNING',
                    entityType: 'INCIDENT',
                    entityId: payload.incidentId,
                });
                if (recipient.email) {
                    await this.mail
                        .send({
                        to: recipient.email,
                        subject: title,
                        html: this.buildSlaEmailHtml({
                            ticketNo: payload.ticketNo,
                            title: payload.title,
                            minutesRemaining: payload.minutesRemaining,
                            type: 'warning',
                        }),
                    })
                        .catch((e) => this.logger.warn(`Khong gui duoc email SLA warning cho ${recipient.email}: ${e.message}`));
                }
            }
            this.logger.warn(`Da gui canh bao SLA cho ${recipients.length} nguoi - ticket ${payload.ticketNo}`);
        }
        catch (error) {
            this.logger.error('Loi xu ly SLA warning event:', error);
        }
    }
    async handleIncidentSlaBreached(payload) {
        try {
            const title = `🚨 Vi phạm SLA: ${payload.ticketNo}`;
            const body = `Ticket "${payload.title}" đã vi phạm SLA và được tự động leo thang. Yêu cầu xử lý khẩn cấp.`;
            const recipients = await this.collectSlaRecipients(null, payload.assignedGroupId, 'incident:escalate:all');
            for (const recipient of recipients) {
                await this.sendToUser({
                    userId: recipient.id,
                    title,
                    body,
                    channel: 'IN_APP',
                    eventCode: 'INCIDENT_SLA_BREACHED',
                    entityType: 'INCIDENT',
                    entityId: payload.incidentId,
                });
                if (recipient.email) {
                    await this.mail
                        .send({
                        to: recipient.email,
                        subject: title,
                        html: this.buildSlaEmailHtml({
                            ticketNo: payload.ticketNo,
                            title: payload.title,
                            minutesRemaining: 0,
                            type: 'breached',
                        }),
                    })
                        .catch((e) => this.logger.warn(`Khong gui duoc email SLA breached cho ${recipient.email}: ${e.message}`));
                }
            }
        }
        catch (error) {
            this.logger.error('Loi xu ly SLA breached event:', error);
        }
    }
    async collectSlaRecipients(assignedUserId, _assignedGroupId, managerPermission) {
        const recipientMap = new Map();
        if (assignedUserId) {
            const user = await this.prisma.user.findUnique({
                where: { id: assignedUserId },
                select: { id: true, email: true },
            });
            if (user)
                recipientMap.set(user.id, user);
        }
        const managers = await this.findRecipientsByPermission(managerPermission);
        for (const m of managers) {
            if (m.email)
                recipientMap.set(m.id, { id: m.id, email: m.email });
        }
        return Array.from(recipientMap.values());
    }
    buildSlaEmailHtml(params) {
        const isBreached = params.type === 'breached';
        const accent = isBreached ? '#dc2626' : '#d97706';
        const rows = [
            {
                labelVi: 'Tiêu đề sự cố',
                labelEn: 'Incident title',
                valueHtml: (0, mail_html_layout_util_1.escapeHtml)(params.title),
            },
            {
                labelVi: 'Tình trạng SLA',
                labelEn: 'SLA status',
                valueHtml: isBreached
                    ? '<span style="color:#dc2626;font-weight:700">Đã vi phạm — có thể đã leo thang / Breached — may be escalated</span>'
                    : `<span style="color:#b45309;font-weight:700">Còn ${(0, mail_html_layout_util_1.escapeHtml)(String(params.minutesRemaining))} phút tới hạn / ${(0, mail_html_layout_util_1.escapeHtml)(String(params.minutesRemaining))} minutes to breach</span>`,
            },
        ];
        const tableHtml = (0, mail_html_layout_util_1.buildBilingualDetailTable)(params.ticketNo, rows);
        return (0, mail_html_layout_util_1.buildStandardMailDocument)({
            accentColor: accent,
            bannerTitleVi: isBreached ? '🚨 Vi phạm SLA — ITSM' : '⚠️ Cảnh báo SLA — ITSM',
            bannerTitleEn: isBreached ? 'SLA breach — ITSM' : 'SLA warning — ITSM',
            introVi: isBreached
                ? 'Sự cố sau đã vi phạm SLA và có thể đã được leo thang tự động:'
                : 'Sự cố sau đang gần hết hạn SLA — vui lòng xử lý ngay:',
            introEn: isBreached
                ? 'The following incident has breached SLA and may have been auto-escalated:'
                : 'The following incident is close to its SLA deadline — please act immediately:',
            tableHtml,
            noteVi: 'Anh/Chị vui lòng đăng nhập ITSM để cập nhật trạng thái và xử lý theo đúng quy trình SLA.',
            noteEn: 'Please log in to ITSM to update status and process the ticket per SLA policy.',
        });
    }
    buildNewIncidentEmailHtml(params) {
        const rows = [
            {
                labelVi: 'Cán bộ khởi tạo',
                labelEn: 'Request creator',
                valueHtml: (0, mail_html_layout_util_1.escapeHtml)(params.creatorName),
            },
            {
                labelVi: 'Nhóm tiếp nhận',
                labelEn: 'Assigned queue',
                valueHtml: (0, mail_html_layout_util_1.escapeHtml)(params.groupName),
            },
            {
                labelVi: 'Tiêu đề',
                labelEn: 'Title',
                valueHtml: (0, mail_html_layout_util_1.escapeHtml)(params.incidentTitle),
            },
            {
                labelVi: 'Mức ưu tiên',
                labelEn: 'Priority',
                valueHtml: (0, mail_html_layout_util_1.escapeHtml)(params.priorityCode),
            },
        ];
        const tableHtml = (0, mail_html_layout_util_1.buildBilingualDetailTable)(params.ticketNo, rows);
        return (0, mail_html_layout_util_1.buildStandardMailDocument)({
            accentColor: '#2563eb',
            bannerTitleVi: 'Phiếu sự cố mới — ITSM',
            bannerTitleEn: 'New incident — ITSM',
            introVi: 'Có phiếu sự cố mới được phân vào nhóm xử lý của Anh/Chị:',
            introEn: 'A new incident has been assigned to your processing queue:',
            tableHtml,
            noteVi: 'Vui lòng đăng nhập cổng ITSM để tiếp nhận và xử lý đúng SLA.',
            noteEn: 'Please log in to the ITSM portal to take ownership and meet SLA targets.',
            actionUrl: params.detailUrl,
            actionLabelVi: 'Mở phiếu trên ITSM',
            actionLabelEn: 'Open ticket in ITSM',
        });
    }
    async processNotificationRules(eventCode, context) {
        const rules = await this.prisma.notificationRule.findMany({
            where: { eventCode, isActive: true },
        });
        for (const rule of rules) {
            const template = await this.prisma.notificationTemplate.findUnique({
                where: { code: rule.templateCode },
            });
            if (!template)
                continue;
            const recipients = await this.findRecipientsByPermission(rule.recipientPermission);
            for (const recipient of recipients) {
                const body = this.renderTemplate(template.bodyTemplate, context);
                const subject = template.subjectTemplate
                    ? this.renderTemplate(template.subjectTemplate, context)
                    : body;
                await this.sendToUser({
                    userId: recipient.id,
                    title: subject,
                    body,
                    channel: rule.channel,
                    eventCode,
                    entityType: context['entity_type'],
                    entityId: context['entity_id'],
                });
                if (rule.channel === 'EMAIL' && recipient.email) {
                    const html = (0, mail_html_layout_util_1.buildRuleBasedNotificationEmailHtml)({
                        recipientFullName: recipient.fullName,
                        context,
                        bodyPlain: body,
                    });
                    await this.mail.send({ to: recipient.email, subject, html }).catch((e) => {
                        this.logger.warn(`Khong gui duoc email cho ${recipient.email}: ${e.message}`);
                    });
                }
            }
        }
    }
    async findRecipientsByPermission(permissionKey) {
        const [resource, action, scope] = permissionKey.split(':');
        const permission = await this.prisma.permission.findFirst({
            where: { resource, action, scope },
        });
        if (!permission)
            return [];
        const userRoles = await this.prisma.userRole.findMany({
            where: {
                role: { rolePermissions: { some: { permissionId: permission.id } } },
            },
            include: { user: { select: { id: true, email: true, fullName: true } } },
            distinct: ['userId'],
        });
        return userRoles.map((ur) => ur.user);
    }
    renderTemplate(template, context) {
        return template.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key] ?? `{{${key}}}`);
    }
};
exports.NotificationService = NotificationService;
__decorate([
    (0, event_emitter_1.OnEvent)('incident.created'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationService.prototype, "handleIncidentCreated", null);
__decorate([
    (0, event_emitter_1.OnEvent)('incident.transitioned'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationService.prototype, "handleIncidentTransitioned", null);
__decorate([
    (0, event_emitter_1.OnEvent)('change.submitted'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationService.prototype, "handleChangeSubmitted", null);
__decorate([
    (0, event_emitter_1.OnEvent)('change.vote_completed'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationService.prototype, "handleChangeVoteCompleted", null);
__decorate([
    (0, event_emitter_1.OnEvent)('incident.sla.warning'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationService.prototype, "handleIncidentSlaWarning", null);
__decorate([
    (0, event_emitter_1.OnEvent)('incident.sla.breached'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationService.prototype, "handleIncidentSlaBreached", null);
exports.NotificationService = NotificationService = NotificationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        mail_service_1.MailService,
        events_gateway_1.EventsGateway,
        config_1.ConfigService])
], NotificationService);
//# sourceMappingURL=notification.service.js.map