import { PrismaService } from '../../infra/prisma/prisma.service';
type ConditionFn = (entity: unknown, actorId: string, prisma: PrismaService) => Promise<boolean>;
export declare class ConditionRegistry {
    private readonly prisma;
    private readonly logger;
    private readonly registry;
    constructor(prisma: PrismaService);
    private registerAll;
    register(name: string, fn: ConditionFn): void;
    evaluate(name: string, entity: unknown, actorId: string): Promise<boolean>;
    has(name: string): boolean;
}
export {};
