import { PrismaService } from '../../infra/prisma/prisma.service';
import type { CreateAssignmentGroupDto, UpdateAssignmentGroupDto, AddMemberDto } from './dto/assignment-group.dto';
export declare class AssignmentGroupService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(includeInactive?: boolean): Promise<({
        _count: {
            assignedIncidents: number;
            members: number;
        };
        members: ({
            user: {
                id: string;
                email: string;
                fullName: string;
            };
        } & {
            createdAt: Date;
            role: string;
            userId: string;
            groupId: string;
        })[];
    } & {
        id: string;
        code: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
    })[]>;
    findOne(id: string): Promise<{
        _count: {
            assignedIncidents: number;
        };
        members: ({
            user: {
                id: string;
                orgUnit: {
                    name: string;
                } | null;
                email: string;
                fullName: string;
            };
        } & {
            createdAt: Date;
            role: string;
            userId: string;
            groupId: string;
        })[];
    } & {
        id: string;
        code: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
    }>;
    create(dto: CreateAssignmentGroupDto): Promise<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
    }>;
    update(id: string, dto: UpdateAssignmentGroupDto): Promise<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
    }>;
    deactivate(id: string): Promise<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
    }>;
    addMember(groupId: string, dto: AddMemberDto): Promise<{
        user: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        createdAt: Date;
        role: string;
        userId: string;
        groupId: string;
    }>;
    removeMember(groupId: string, userId: string): Promise<void>;
    updateMemberRole(groupId: string, userId: string, role: string): Promise<{
        user: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        createdAt: Date;
        role: string;
        userId: string;
        groupId: string;
    }>;
    assertUserInGroup(groupId: string, userId: string): Promise<void>;
    getGroupMembers(groupId: string): Promise<({
        user: {
            id: string;
            isActive: boolean;
            email: string;
            fullName: string;
        };
    } & {
        createdAt: Date;
        role: string;
        userId: string;
        groupId: string;
    })[]>;
}
