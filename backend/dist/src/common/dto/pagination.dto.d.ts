export declare class PaginationDto {
    page: number;
    pageSize: number;
}
export interface PaginatedResult<T> {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
export declare function createPaginatedResult<T>(data: T[], total: number, page: number, pageSize: number): PaginatedResult<T>;
