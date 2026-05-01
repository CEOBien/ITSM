import { SetMetadata } from '@nestjs/common';
import { IS_PUBLIC_KEY } from '../guards/jwt-auth.guard';

/**
 * @Public() — danh dau endpoint khong can xac thuc JWT
 * Vi du: POST /auth/login, GET /health
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
