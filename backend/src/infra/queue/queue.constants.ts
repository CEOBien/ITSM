/**
 * Ten cac queue trong he thong BullMQ
 */
export const QUEUE_NAMES = {
  SLA_CHECK: 'sla-check',
  EMAIL: 'email',
  NOTIFICATION: 'notification',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
