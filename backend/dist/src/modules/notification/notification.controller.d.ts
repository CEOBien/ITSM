import { NotificationService } from './notification.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class NotificationController {
    private readonly notificationService;
    constructor(notificationService: NotificationService);
    getMyNotifications(user: AuthUser, pagination: PaginationDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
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
    getUnreadCount(user: AuthUser): Promise<number>;
    markAsRead(id: string, user: AuthUser): Promise<import(".prisma/client").Prisma.BatchPayload>;
    markAllAsRead(user: AuthUser): Promise<import(".prisma/client").Prisma.BatchPayload>;
}
