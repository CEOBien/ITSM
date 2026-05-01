import { MonitorService } from './monitor.service';
export declare class MonitorController {
    private readonly service;
    constructor(service: MonitorService);
    getMetrics(): Promise<import("./monitor.service").SystemMetrics>;
}
