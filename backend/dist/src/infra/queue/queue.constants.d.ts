export declare const QUEUE_NAMES: {
    readonly SLA_CHECK: "sla-check";
    readonly EMAIL: "email";
    readonly NOTIFICATION: "notification";
};
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
