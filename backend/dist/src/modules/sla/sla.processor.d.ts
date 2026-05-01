import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { SystemConfigService } from '../../domain/config/system-config.service';
export declare class SlaProcessor {
    private readonly prisma;
    private readonly systemConfig;
    private readonly eventEmitter;
    private readonly logger;
    constructor(prisma: PrismaService, systemConfig: SystemConfigService, eventEmitter: EventEmitter2);
    handleSlaCheck(): Promise<void>;
    private checkWarnings;
    private checkBreaches;
    private autoCloseResolved;
}
