import { OrgService } from './org.service';
export declare class OrgController {
    private readonly orgService;
    constructor(orgService: OrgService);
    findAll(): Promise<({
        children: {
            id: string;
            code: string;
            name: string;
            level: number;
            parentId: string | null;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
        }[];
    } & {
        id: string;
        code: string;
        name: string;
        level: number;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
    })[]>;
    getTree(): Promise<{
        id: string;
        code: string;
        name: string;
        level: number;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
    }[]>;
    findOne(id: string): Promise<{
        parent: {
            id: string;
            code: string;
            name: string;
            level: number;
            parentId: string | null;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
        } | null;
        children: {
            id: string;
            code: string;
            name: string;
            level: number;
            parentId: string | null;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
        }[];
        users: {
            id: string;
            email: string;
            fullName: string;
        }[];
    } & {
        id: string;
        code: string;
        name: string;
        level: number;
        parentId: string | null;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
    }>;
}
