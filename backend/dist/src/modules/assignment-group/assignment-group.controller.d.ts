import { AssignmentGroupService } from './assignment-group.service';
import { AddMemberDto, CreateAssignmentGroupDto, UpdateAssignmentGroupDto, UpdateGroupMemberRoleDto } from './dto/assignment-group.dto';
export declare class AssignmentGroupController {
    private readonly service;
    constructor(service: AssignmentGroupService);
    findAll(includeInactive?: boolean): Promise<({
        members: ({
            user: {
                id: string;
                email: string;
                fullName: string;
            };
        } & {
            createdAt: Date;
            role: string;
            groupId: string;
            userId: string;
        })[];
        _count: {
            members: number;
            assignedIncidents: number;
        };
    } & {
        id: string;
        name: string;
        code: string;
        description: string | null;
        email: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    })[]>;
    findOne(id: string): Promise<{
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
            role: string;
            groupId: string;
            userId: string;
        })[];
        _count: {
            assignedIncidents: number;
        };
    } & {
        id: string;
        name: string;
        code: string;
        description: string | null;
        email: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getMembers(id: string): Promise<({
        user: {
            id: string;
            email: string;
            isActive: boolean;
            fullName: string;
        };
    } & {
        createdAt: Date;
        role: string;
        groupId: string;
        userId: string;
    })[]>;
    create(dto: CreateAssignmentGroupDto): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        email: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(id: string, dto: UpdateAssignmentGroupDto): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        email: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    deactivate(id: string): Promise<{
        id: string;
        name: string;
        code: string;
        description: string | null;
        email: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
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
        groupId: string;
        userId: string;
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
        groupId: string;
        userId: string;
    }>;
    removeMember(id: string, userId: string): Promise<void>;
}
