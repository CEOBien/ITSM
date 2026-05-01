import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { MailService } from '../../infra/mail/mail.service';
import { EventsGateway } from '../../infra/websocket/events.gateway';
import { PaginationDto, createPaginatedResult } from '../../common/dto/pagination.dto';
import {
  buildBilingualDetailTable,
  buildRuleBasedNotificationEmailHtml,
  buildStandardMailDocument,
  escapeHtml,
  type BilingualMailRow,
} from './mail-html-layout.util';

/**
 * NotificationService — xu ly thong bao su kien
 * Lang nghe event tu EventEmitter, doc NotificationRule tu DB va gui di
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly wsGateway: EventsGateway,
    private readonly config: ConfigService,
  ) {}

  /**
   * Lay danh sach notification cua user
   */
  async getUserNotifications(userId: string, pagination: PaginationDto) {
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
    return createPaginatedResult(data, total, page, pageSize);
  }

  /**
   * Danh dau notification da doc
   */
  async markAsRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  /**
   * Danh dau tat ca da doc
   */
  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  /**
   * Dem so notification chua doc
   */
  async getUnreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, isRead: false } });
  }

  /**
   * Gui notification den user va luu vao DB
   */
  async sendToUser(params: {
    userId: string;
    title: string;
    body: string;
    channel: string;
    eventCode: string;
    entityType?: string;
    entityId?: string;
  }) {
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

    // Push real-time qua WebSocket
    if (params.channel === 'IN_APP') {
      this.wsGateway.sendToUser(params.userId, 'notification', notification);
    }

    return notification;
  }

  /**
   * Ticket moi — thong bao thanh vien nhom duoc phan cong (IN_APP + email)
   * De nguoi xu ly biet co phieu can tiep nhan ma khong can rule DB.
   */
  @OnEvent('incident.created')
  async handleIncidentCreated(payload: {
    incident: {
      id: string;
      ticketNo: string;
      title: string;
      priorityCode: string;
      assignedGroupId: string | null;
      creator?: { fullName?: string | null };
    };
    actorId: string;
  }) {
    const { incident, actorId } = payload;

    if (!incident.assignedGroupId) {
      this.logger.debug(
        `incident.created: bo qua thong bao — ticket ${incident.ticketNo} chua gan nhom xu ly`,
      );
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

      const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000').replace(/\/$/, '');
      const detailUrl = `${frontendUrl}/incidents/${incident.id}`;
      const title = `Phiếu mới: ${incident.ticketNo}`;
      const creatorLabel = incident.creator?.fullName?.trim() || 'Người báo cáo';
      const bodyLine = `Sự cố "${incident.title}" vừa được tạo — nhóm ${group.name} — ưu tiên ${incident.priorityCode}. Người báo cáo: ${creatorLabel}.`;

      let memberNotified = 0;
      for (const m of members) {
        if (!m.user.isActive) continue;
        if (m.userId === actorId) continue;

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
            .catch((e: Error) =>
              this.logger.warn(`Khong gui email ticket moi cho ${m.user.email}: ${e.message}`),
            );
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
          .catch((e: Error) => this.logger.warn(`Khong gui email hop thu nhom ${groupMail}: ${e.message}`));
      }

      this.logger.log(
        `incident.created: da thong bao ${memberNotified} thanh vien + hop thu nhom=${Boolean(groupMail)} — ${incident.ticketNo}`,
      );
    } catch (error) {
      this.logger.error('Loi xu ly incident.created (thong bao nhom):', error);
    }
  }

  /**
   * Xu ly event chuyen trang thai incident
   * Lang nghe tu WorkflowService -> tim NotificationRule -> gui
   */
  @OnEvent('incident.transitioned')
  async handleIncidentTransitioned(payload: {
    incident: { id: string; ticketNo: string; title: string };
    fromStatus: string;
    toStatus: string;
    actorId: string;
    notifyEventKey: string | null;
  }) {
    if (!payload.notifyEventKey) return;

    try {
      await this.processNotificationRules(payload.notifyEventKey, {
        ticket_no: payload.incident.ticketNo,
        title: payload.incident.title,
        from_status: payload.fromStatus,
        to_status: payload.toStatus,
        entity_type: 'INCIDENT',
        entity_id: payload.incident.id,
      });
    } catch (error) {
      this.logger.error('Loi gui thong bao incident transitioned:', error);
    }
  }

  /**
   * Xu ly event change submitted
   */
  @OnEvent('change.submitted')
  async handleChangeSubmitted(payload: {
    change: { id: string; crNo: string; title: string };
    eventKey: string;
  }) {
    try {
      await this.processNotificationRules(payload.eventKey, {
        cr_no: payload.change.crNo,
        title: payload.change.title,
        entity_type: 'CHANGE',
        entity_id: payload.change.id,
      });
    } catch (error) {
      this.logger.error('Loi gui thong bao change submitted:', error);
    }
  }

  /**
   * Xu ly event change vote completed
   */
  @OnEvent('change.vote_completed')
  async handleChangeVoteCompleted(payload: {
    change: { id: string; crNo: string; title: string; createdBy: string };
    result: string;
    eventKey: string;
  }) {
    try {
      await this.processNotificationRules(payload.eventKey, {
        cr_no: payload.change.crNo,
        title: payload.change.title,
        entity_type: 'CHANGE',
        entity_id: payload.change.id,
        result: payload.result,
      });
    } catch (error) {
      this.logger.error('Loi gui thong bao change vote:', error);
    }
  }

  /**
   * Xu ly canh bao SLA sap bi vi pham
   * Gui thong bao + email cho nguoi duoc giao va nhom quan ly incident
   */
  @OnEvent('incident.sla.warning')
  async handleIncidentSlaWarning(payload: {
    incidentId: string;
    ticketNo: string;
    title: string;
    minutesRemaining: number;
    assignedUserId: string | null;
    assignedGroupId: string | null;
  }) {
    try {
      const title = `⚠️ Cảnh báo SLA: ${payload.ticketNo}`;
      const body = `Ticket "${payload.title}" còn ${payload.minutesRemaining} phút trước khi vi phạm SLA. Vui lòng xử lý ngay.`;

      const recipients = await this.collectSlaRecipients(
        payload.assignedUserId,
        payload.assignedGroupId,
        'incident:escalate:all',
      );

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
            .catch((e: Error) =>
              this.logger.warn(`Khong gui duoc email SLA warning cho ${recipient.email}: ${e.message}`),
            );
        }
      }

      this.logger.warn(
        `Da gui canh bao SLA cho ${recipients.length} nguoi - ticket ${payload.ticketNo}`,
      );
    } catch (error) {
      this.logger.error('Loi xu ly SLA warning event:', error);
    }
  }

  /**
   * Xu ly vi pham SLA da xay ra
   * Gui thong bao + email khan cap cho nguoi duoc giao va incident manager
   */
  @OnEvent('incident.sla.breached')
  async handleIncidentSlaBreached(payload: {
    incidentId: string;
    ticketNo: string;
    title: string;
    assignedGroupId: string | null;
  }) {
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
            .catch((e: Error) =>
              this.logger.warn(`Khong gui duoc email SLA breached cho ${recipient.email}: ${e.message}`),
            );
        }
      }
    } catch (error) {
      this.logger.error('Loi xu ly SLA breached event:', error);
    }
  }

  /**
   * Gom danh sach nguoi nhan cho canh bao SLA:
   * 1. Nguoi duoc giao truc tiep (assignedUser)
   * 2. Tat ca incident manager (co requiredPermission)
   */
  private async collectSlaRecipients(
    assignedUserId: string | null,
    _assignedGroupId: string | null,
    managerPermission: string,
  ): Promise<Array<{ id: string; email: string }>> {
    const recipientMap = new Map<string, { id: string; email: string }>();

    if (assignedUserId) {
      const user = await this.prisma.user.findUnique({
        where: { id: assignedUserId },
        select: { id: true, email: true },
      });
      if (user) recipientMap.set(user.id, user);
    }

    const managers = await this.findRecipientsByPermission(managerPermission);
    for (const m of managers) {
      if (m.email) recipientMap.set(m.id, { id: m.id, email: m.email });
    }

    return Array.from(recipientMap.values());
  }

  /**
   * Tao noi dung HTML cho email canh bao SLA (layout song ngu + bang peach)
   */
  private buildSlaEmailHtml(params: {
    ticketNo: string;
    title: string;
    minutesRemaining: number;
    type: 'warning' | 'breached';
  }): string {
    const isBreached = params.type === 'breached';
    const accent = isBreached ? '#dc2626' : '#d97706';
    const rows: BilingualMailRow[] = [
      {
        labelVi: 'Tiêu đề sự cố',
        labelEn: 'Incident title',
        valueHtml: escapeHtml(params.title),
      },
      {
        labelVi: 'Tình trạng SLA',
        labelEn: 'SLA status',
        valueHtml: isBreached
          ? '<span style="color:#dc2626;font-weight:700">Đã vi phạm — có thể đã leo thang / Breached — may be escalated</span>'
          : `<span style="color:#b45309;font-weight:700">Còn ${escapeHtml(String(params.minutesRemaining))} phút tới hạn / ${escapeHtml(String(params.minutesRemaining))} minutes to breach</span>`,
      },
    ];
    const tableHtml = buildBilingualDetailTable(params.ticketNo, rows);
    return buildStandardMailDocument({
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
      noteVi:
        'Anh/Chị vui lòng đăng nhập ITSM để cập nhật trạng thái và xử lý theo đúng quy trình SLA.',
      noteEn: 'Please log in to ITSM to update status and process the ticket per SLA policy.',
    });
  }

  /** Email ticket moi — bang thong tin co ban song ngu */
  private buildNewIncidentEmailHtml(params: {
    ticketNo: string;
    incidentTitle: string;
    groupName: string;
    priorityCode: string;
    creatorName: string;
    detailUrl: string;
  }): string {
    const rows: BilingualMailRow[] = [
      {
        labelVi: 'Cán bộ khởi tạo',
        labelEn: 'Request creator',
        valueHtml: escapeHtml(params.creatorName),
      },
      {
        labelVi: 'Nhóm tiếp nhận',
        labelEn: 'Assigned queue',
        valueHtml: escapeHtml(params.groupName),
      },
      {
        labelVi: 'Tiêu đề',
        labelEn: 'Title',
        valueHtml: escapeHtml(params.incidentTitle),
      },
      {
        labelVi: 'Mức ưu tiên',
        labelEn: 'Priority',
        valueHtml: escapeHtml(params.priorityCode),
      },
    ];
    const tableHtml = buildBilingualDetailTable(params.ticketNo, rows);
    return buildStandardMailDocument({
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

  /**
   * Xu ly NotificationRule theo event_code:
   * 1. Lay cac rule active tu DB
   * 2. Tim nguoi nhan theo permission
   * 3. Render template va gui
   */
  private async processNotificationRules(
    eventCode: string,
    context: Record<string, string>,
  ) {
    const rules = await this.prisma.notificationRule.findMany({
      where: { eventCode, isActive: true },
    });

    for (const rule of rules) {
      const template = await this.prisma.notificationTemplate.findUnique({
        where: { code: rule.templateCode },
      });
      if (!template) continue;

      // Tim nguoi nhan co permission tuong ung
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
          const html = buildRuleBasedNotificationEmailHtml({
            recipientFullName: recipient.fullName,
            context,
            bodyPlain: body,
          });
          await this.mail.send({ to: recipient.email, subject, html }).catch((e: Error) => {
            this.logger.warn(`Khong gui duoc email cho ${recipient.email}: ${e.message}`);
          });
        }
      }
    }
  }

  /**
   * Tim user co permission tuong ung
   */
  private async findRecipientsByPermission(permissionKey: string) {
    const [resource, action, scope] = permissionKey.split(':');

    const permission = await this.prisma.permission.findFirst({
      where: { resource, action, scope },
    });
    if (!permission) return [];

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        role: { rolePermissions: { some: { permissionId: permission.id } } },
      },
      include: { user: { select: { id: true, email: true, fullName: true } } },
      distinct: ['userId'],
    });

    return userRoles.map((ur) => ur.user);
  }

  private renderTemplate(template: string, context: Record<string, string>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => context[key as string] ?? `{{${key}}}`);
  }
}
