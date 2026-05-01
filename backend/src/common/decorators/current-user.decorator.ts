import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  orgUnitId: string | null;
}

/**
 * @CurrentUser() — lay thong tin user dang dang nhap tu JWT payload
 * Su dung trong controller sau khi da qua JwtAuthGuard
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<Request & { user: AuthUser }>();
    return request.user;
  },
);
