export declare class CreateAssignmentGroupDto {
    name: string;
    code: string;
    description?: string;
    email?: string;
}
export declare class UpdateAssignmentGroupDto {
    name?: string;
    description?: string;
    email?: string;
}
export declare class AddMemberDto {
    userId: string;
    role?: string;
}
export declare class UpdateGroupMemberRoleDto {
    role: string;
}
