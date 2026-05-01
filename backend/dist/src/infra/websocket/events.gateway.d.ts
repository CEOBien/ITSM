import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
export declare class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly jwtService;
    private readonly config;
    private readonly server;
    private readonly logger;
    private readonly socketUserMap;
    constructor(jwtService: JwtService, config: ConfigService);
    handleConnection(client: Socket): void;
    handleDisconnect(client: Socket): void;
    handleJoin(client: Socket): {
        success: boolean;
        message: string;
        userId?: undefined;
    } | {
        success: boolean;
        userId: string;
        message?: undefined;
    };
    sendToUser(userId: string, event: string, data: unknown): void;
    broadcast(event: string, data: unknown): void;
    handleNotificationEvent(payload: {
        userId: string;
        notification: unknown;
    }): void;
}
