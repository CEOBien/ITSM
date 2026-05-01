import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { SystemConfigService } from '../../domain/config/system-config.service';
import { SlaProcessor } from './sla.processor';
export declare class SlaScheduler implements OnModuleInit, OnModuleDestroy {
    private readonly slaProcessor;
    private readonly systemConfig;
    private readonly logger;
    private intervalHandle;
    constructor(slaProcessor: SlaProcessor, systemConfig: SystemConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): void;
    private runCheck;
}
