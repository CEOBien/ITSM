import { AssignmentGroupService } from './assignment-group.service';
import { AddMemberDto, CreateAssignmentGroupDto, UpdateAssignmentGroupDto, UpdateGroupMemberRoleDto } from './dto/assignment-group.dto';
export declare class AssignmentGroupController {
    private readonly service;
    constructor(service: AssignmentGroupService);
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
    getMembers(id: string): Promise<({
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
    addMember(id: string, dto: AddMemberDto): Promise<{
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
    updateRole(id: string, userId: string, dto: UpdateGroupMemberRoleDto): Promise<{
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
    removeMember(id: string, userId: string): Promise<void>;
}
