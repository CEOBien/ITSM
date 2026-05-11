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
            userId: string;
            role: string;
            groupId: string;
        })[];
    } & {
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        code: string;
    })[]>;
    findOne(id: string): Promise<{
        _count: {
            assignedIncidents: number;
        };
        members: ({
            user: {
                id: string;
                email: string;
                fullName: string;
                orgUnit: {
                    name: string;
                } | null;
            };
        } & {
            createdAt: Date;
            userId: string;
            role: string;
            groupId: string;
        })[];
    } & {
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        code: string;
    }>;
    create(dto: CreateAssignmentGroupDto): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        code: string;
    }>;
    update(id: string, dto: UpdateAssignmentGroupDto): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        code: string;
    }>;
    deactivate(id: string): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        code: string;
    }>;
    addMember(groupId: string, dto: AddMemberDto): Promise<{
        user: {
            id: string;
            email: string;
            fullName: string;
        };
    } & {
        createdAt: Date;
        userId: string;
        role: string;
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
        userId: string;
        role: string;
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
        userId: string;
        role: string;
        groupId: string;
    })[]>;
}
