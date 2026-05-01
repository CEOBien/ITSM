import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
}

/**
 * EventsGateway — WebSocket gateway cho real-time notification
 * userId duoc xac thuc qua JWT tu socket handshake, khong tin tuong client tu khai bao.
 */
@WebSocketGateway({
  cors: {
    origin: process.env['FRONTEND_URL'] ?? 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/events',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private readonly server!: Server;

  private readonly logger = new Logger(EventsGateway.name);
  // Map socketId -> userId da xac thuc
  private readonly socketUserMap = new Map<string, string>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Xac thuc JWT khi client ket noi.
   * Token can duoc gui qua socket.handshake.auth.token.
   * Ngat ket noi ngay neu token khong hop le.
   */
  handleConnection(client: Socket) {
    const token = client.handshake.auth?.token as string | undefined;

    if (!token) {
      this.logger.warn(`Client ${client.id} ket noi khong co token — ngat ket noi`);
      client.disconnect(true);
      return;
    }

    try {
      const secret = this.config.get<string>('JWT_SECRET', 'fallback-secret');
      const payload = this.jwtService.verify<JwtPayload>(token, { secret });
      const userId = payload.sub;

      this.socketUserMap.set(client.id, userId);
      void client.join(`user:${userId}`);

      this.logger.log(`Client ${client.id} ket noi — userId: ${userId}`);
    } catch {
      this.logger.warn(`Client ${client.id} token khong hop le — ngat ket noi`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = this.socketUserMap.get(client.id);
    this.socketUserMap.delete(client.id);
    this.logger.log(`Client ${client.id} ngat ket noi${userId ? ` (userId: ${userId})` : ''}`);
  }

  /**
   * Event 'join' van duoc giu de tuong thich nguoc, nhung userId lay tu JWT da xac thuc.
   * Client khong the tu khai bao userId khac.
   */
  @SubscribeMessage('join')
  handleJoin(@ConnectedSocket() client: Socket) {
    const userId = this.socketUserMap.get(client.id);
    if (!userId) {
      client.disconnect(true);
      return { success: false, message: 'Chua xac thuc' };
    }

    this.logger.log(`User ${userId} da trong room (xac thuc qua JWT)`);
    return { success: true, userId };
  }

  /**
   * Gui notification den mot user cu the
   */
  sendToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  /**
   * Gui notification den tat ca user dang online
   */
  broadcast(event: string, data: unknown) {
    this.server.emit(event, data);
  }

  /**
   * Lang nghe event notification.send tu EventEmitter de day len WebSocket
   */
  @OnEvent('notification.send')
  handleNotificationEvent(payload: { userId: string; notification: unknown }) {
    this.sendToUser(payload.userId, 'notification', payload.notification);
  }
}
