import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

interface ErrorBody {
  code?: string;
  message?: string;
  details?: unknown[];
}

/**
 * GlobalExceptionFilter — chuyen moi loi thanh response JSON nhat quan
 * Format: { success: false, error: { code, message, details } }
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Hệ thống gặp sự cố. Vui lòng thử lại sau.';
    let details: unknown[] = [];

    if (exception instanceof HttpException) {
      httpStatus = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const body = exceptionResponse as ErrorBody & { message?: string | string[] };
        code = body.code ?? this.getDefaultCode(httpStatus);
        if (Array.isArray(body.message)) {
          message = 'Dữ liệu đầu vào không hợp lệ';
          details = body.message;
        } else {
          message = body.message ?? message;
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unexpected error: ${exception.message}`, exception.stack);
    }

    response.status(httpStatus).json({
      success: false,
      error: {
        code,
        message,
        details,
      },
    });
  }

  private getDefaultCode(status: number): string {
    const codes: Record<number, string> = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'VALIDATION_ERROR',
      500: 'INTERNAL_ERROR',
    };
    return codes[status] ?? 'UNKNOWN_ERROR';
  }
}
