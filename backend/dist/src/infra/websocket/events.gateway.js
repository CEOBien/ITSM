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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var EventsGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventsGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
let EventsGateway = EventsGateway_1 = class EventsGateway {
    constructor(jwtService, config) {
        this.jwtService = jwtService;
        this.config = config;
        this.logger = new common_1.Logger(EventsGateway_1.name);
        this.socketUserMap = new Map();
    }
    handleConnection(client) {
        const token = client.handshake.auth?.token;
        if (!token) {
            this.logger.warn(`Client ${client.id} ket noi khong co token — ngat ket noi`);
            client.disconnect(true);
            return;
        }
        try {
            const secret = this.config.get('JWT_SECRET', 'fallback-secret');
            const payload = this.jwtService.verify(token, { secret });
            const userId = payload.sub;
            this.socketUserMap.set(client.id, userId);
            void client.join(`user:${userId}`);
            this.logger.log(`Client ${client.id} ket noi — userId: ${userId}`);
        }
        catch {
            this.logger.warn(`Client ${client.id} token khong hop le — ngat ket noi`);
            client.disconnect(true);
        }
    }
    handleDisconnect(client) {
        const userId = this.socketUserMap.get(client.id);
        this.socketUserMap.delete(client.id);
        this.logger.log(`Client ${client.id} ngat ket noi${userId ? ` (userId: ${userId})` : ''}`);
    }
    handleJoin(client) {
        const userId = this.socketUserMap.get(client.id);
        if (!userId) {
            client.disconnect(true);
            return { success: false, message: 'Chua xac thuc' };
        }
        this.logger.log(`User ${userId} da trong room (xac thuc qua JWT)`);
        return { success: true, userId };
    }
    sendToUser(userId, event, data) {
        this.server.to(`user:${userId}`).emit(event, data);
    }
    broadcast(event, data) {
        this.server.emit(event, data);
    }
    handleNotificationEvent(payload) {
        this.sendToUser(payload.userId, 'notification', payload.notification);
    }
};
exports.EventsGateway = EventsGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], EventsGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('join'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket]),
    __metadata("design:returntype", void 0)
], EventsGateway.prototype, "handleJoin", null);
__decorate([
    (0, event_emitter_1.OnEvent)('notification.send'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EventsGateway.prototype, "handleNotificationEvent", null);
exports.EventsGateway = EventsGateway = EventsGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: process.env['FRONTEND_URL'] ?? 'http://localhost:3000',
            credentials: true,
        },
        namespace: '/events',
    }),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        config_1.ConfigService])
], EventsGateway);
//# sourceMappingURL=events.gateway.js.map