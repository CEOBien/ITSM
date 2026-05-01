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
var SlaScheduler_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlaScheduler = void 0;
const common_1 = require("@nestjs/common");
const system_config_service_1 = require("../../domain/config/system-config.service");
const sla_processor_1 = require("./sla.processor");
let SlaScheduler = SlaScheduler_1 = class SlaScheduler {
    constructor(slaProcessor, systemConfig) {
        this.slaProcessor = slaProcessor;
        this.systemConfig = systemConfig;
        this.logger = new common_1.Logger(SlaScheduler_1.name);
        this.intervalHandle = null;
    }
    async onModuleInit() {
        const intervalMinutes = await this.systemConfig.getNumber('SLA_CHECK_INTERVAL_MINUTES', 5);
        const intervalMs = intervalMinutes * 60_000;
        setTimeout(() => void this.runCheck(), 5_000);
        this.intervalHandle = setInterval(() => void this.runCheck(), intervalMs);
        this.logger.log(`SLA scheduler khởi động, kiểm tra mỗi ${intervalMinutes} phút`);
    }
    onModuleDestroy() {
        if (this.intervalHandle) {
            clearInterval(this.intervalHandle);
            this.intervalHandle = null;
        }
    }
    async runCheck() {
        try {
            await this.slaProcessor.handleSlaCheck();
        }
        catch (err) {
            this.logger.error('Lỗi khi chạy SLA check:', err);
        }
    }
};
exports.SlaScheduler = SlaScheduler;
exports.SlaScheduler = SlaScheduler = SlaScheduler_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [sla_processor_1.SlaProcessor,
        system_config_service_1.SystemConfigService])
], SlaScheduler);
//# sourceMappingURL=sla.scheduler.js.map