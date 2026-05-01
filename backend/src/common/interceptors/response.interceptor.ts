import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
}

/**
 * ResponseInterceptor — wrap moi response thanh format chuan
 * { success: true, data: ..., meta: ... }
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        // File/stream — khong wrap JSON (neu wrap se hong tai xuong / blob phia client)
        if (data instanceof StreamableFile) {
          return data as unknown as ApiResponse<T>;
        }

        // Neu data da co field 'success' -> khong wrap them
        if (data && typeof data === 'object' && 'success' in data) {
          return data as unknown as ApiResponse<T>;
        }

        // Neu data co field 'data' va 'total' -> la paginated result
        if (data && typeof data === 'object' && 'total' in data) {
          const paginated = data as unknown as {
            data: unknown;
            total: number;
            page: number;
            pageSize: number;
            totalPages: number;
          };
          return {
            success: true,
            data: paginated.data,
            meta: {
              total: paginated.total,
              page: paginated.page,
              pageSize: paginated.pageSize,
              totalPages: paginated.totalPages,
            },
          } as ApiResponse<T>;
        }

        return { success: true, data };
      }),
    );
  }
}
