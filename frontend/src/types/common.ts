export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface LookupValue {
  id: string;
  groupCode: string;
  code: string;
  label: string;
  orderIndex: number;
  color?: string | null;
  isActive: boolean;
}
