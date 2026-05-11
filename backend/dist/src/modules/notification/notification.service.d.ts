import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { MailService } from '../../infra/mail/mail.service';
import { EventsGateway } from '../../infra/websocket/events.gateway';
import { PaginationDto } from '../../common/dto/pagination.dto';
export declare class NotificationService {
    private readonly prisma;
    private readonly mail;
    private readonly wsGateway;
    private readonly config;
    private readonly logger;
    constructor(prisma: PrismaService, mail: MailService, wsGateway: EventsGateway, config: ConfigService);
    getUserNotifications(userId: string, pagination: PaginationDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        id: string;
        title: string;
        createdAt: Date;
        userId: string;
        entityType: string | null;
        channel: string;
        eventCode: string;
        body: string;
        entityId: string | null;
        isRead: boolean;
        readAt: Date | null;
    }>>;
    markAsRead(id: string, userId: string): Promise<import(".prisma/client").Prisma.BatchPayload>;
    markAllAsRead(userId: string): Promise<import(".prisma/client").Prisma.BatchPayload>;
    getUnreadCount(userId: string): Promise<number>;
    sendToUser(params: {
        userId: string;
        title: string;
        body: string;
        channel: string;
        eventCode: string;
        entityType?: string;
        entityId?: string;
    }): Promise<{
        id: string;
        title: string;
        createdAt: Date;
        userId: string;
        entityType: string | null;
        channel: string;
        eventCode: string;
        body: string;
        entityId: string | null;
        isRead: boolean;
        readAt: Date | null;
    }>;
    handleIncidentCreated(payload: {
        incident: {
            id: string;
            ticketNo: string;
            title: string;
            priorityCode: string;
            assignedGroupId: string | null;
            creator?: {
                fullName?: string | null;
            };
        };
        actorId: string;
    }): Promise<void>;
    handleIncidentTransitioned(payload: {
        incident: {
            id: string;
            ticketNo: string;
            title: string;
        };
        fromStatus: string;
        toStatus: string;
        actorId: string;
        notifyEventKey: string | null;
    }): Promise<void>;
    handleChangeSubmitted(payload: {
        change: {
            id: string;
            crNo: string;
            title: string;
        };
        eventKey: string;
    }): Promise<void>;
    handleChangeVoteCompleted(payload: {
        change: {
            id: string;
            crNo: string;
            title: string;
            createdBy: string;
        };
        result: string;
        eventKey: string;
    }): Promise<void>;
    handleIncidentSlaWarning(payload: {
        incidentId: string;
        ticketNo: string;
        title: string;
        minutesRemaining: number;
        assignedUserId: string | null;
        assignedGroupId: string | null;
    }): Promise<void>;
    handleIncidentSlaBreached(payload: {
        incidentId: string;
        ticketNo: string;
        title: string;
        assignedGroupId: string | null;
    }): Promise<void>;
    private collectSlaRecipients;
    private buildSlaEmailHtml;
    private buildNewIncidentEmailHtml;
    private processNotificationRules;
    private findRecipientsByPermission;
    private renderTemplate;
}
