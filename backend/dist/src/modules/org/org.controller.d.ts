import { OrgService } from './org.service';
export declare class OrgController {
    private readonly orgService;
    constructor(orgService: OrgService);
    findAll(): Promise<({
        children: {
            id: string;
            name: string;
            description: string | null;
            parentId: string | null;
            isActive: boolean;
            createdAt: Date;
            code: string;
            level: number;
        }[];
    } & {
        id: string;
        name: string;
        description: string | null;
        parentId: string | null;
        isActive: boolean;
        createdAt: Date;
        code: string;
        level: number;
    })[]>;
    getTree(): Promise<{
        id: string;
        name: string;
        description: string | null;
        parentId: string | null;
        isActive: boolean;
        createdAt: Date;
        code: string;
        level: number;
    }[]>;
    findOne(id: string): Promise<{
        parent: {
            id: string;
            name: string;
            description: string | null;
            parentId: string | null;
            isActive: boolean;
            createdAt: Date;
            code: string;
            level: number;
        } | null;
        children: {
            id: string;
            name: string;
            description: string | null;
            parentId: string | null;
            isActive: boolean;
            createdAt: Date;
            code: string;
            level: number;
        }[];
        users: {
            id: string;
            email: string;
            fullName: string;
        }[];
    } & {
        id: string;
        name: string;
        description: string | null;
        parentId: string | null;
        isActive: boolean;
        createdAt: Date;
        code: string;
        level: number;
    }>;
}
