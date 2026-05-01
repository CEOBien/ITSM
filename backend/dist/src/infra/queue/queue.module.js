"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueModule = void 0;
const common_1 = require("@nestjs/common");
const bull_1 = require("@nestjs/bull");
const config_1 = require("@nestjs/config");
const queue_constants_1 = require("./queue.constants");
function parseRedisUrl(url) {
    try {
        const parsed = new URL(url);
        return {
            host: parsed.hostname || 'localhost',
            port: parsed.port ? parseInt(parsed.port, 10) : 6379,
            password: parsed.password || undefined,
            db: parsed.pathname ? parseInt(parsed.pathname.slice(1), 10) || 0 : 0,
        };
    }
    catch {
        return { host: 'localhost', port: 6379 };
    }
}
let QueueModule = class QueueModule {
};
exports.QueueModule = QueueModule;
exports.QueueModule = QueueModule = __decorate([
    (0, common_1.Module)({
        imports: [
            bull_1.BullModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: (config) => {
                    const redisUrl = config.get('REDIS_URL', 'redis://localhost:6379');
                    const redisOpts = parseRedisUrl(redisUrl);
                    return {
                        redis: {
                            ...redisOpts,
                            maxRetriesPerRequest: null,
                            enableReadyCheck: false,
                            retryStrategy: (times) => Math.min(times * 500, 10_000),
                        },
                        defaultJobOptions: {
                            attempts: 3,
                            backoff: { type: 'exponential', delay: 5000 },
                            removeOnComplete: 100,
                            removeOnFail: 200,
                        },
                    };
                },
                inject: [config_1.ConfigService],
            }),
            bull_1.BullModule.registerQueue({ name: queue_constants_1.QUEUE_NAMES.SLA_CHECK }, { name: queue_constants_1.QUEUE_NAMES.EMAIL }, { name: queue_constants_1.QUEUE_NAMES.NOTIFICATION }),
        ],
        exports: [bull_1.BullModule],
    })
], QueueModule);
//# sourceMappingURL=queue.module.js.map