import { NotificationService } from './notification.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class NotificationController {
    private readonly notificationService;
    constructor(notificationService: NotificationService);
    getMyNotifications(user: AuthUser, pagination: PaginationDto): Promise<import("../../common/dto/pagination.dto").PaginatedResult<{
        id: string;
        createdAt: Date;
        entityType: string | null;
        channel: string;
        userId: string;
        title: string;
        entityId: string | null;
        body: string;
        eventCode: string;
        isRead: boolean;
        readAt: Date | null;
    }>>;
    getUnreadCount(user: AuthUser): Promise<number>;
    markAsRead(id: string, user: AuthUser): Promise<import(".prisma/client").Prisma.BatchPayload>;
    markAllAsRead(user: AuthUser): Promise<import(".prisma/client").Prisma.BatchPayload>;
}
