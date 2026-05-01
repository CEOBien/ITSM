import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto } from './dto/login.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(dto: LoginDto): Promise<import("./dto/login.dto").AuthResponseDto>;
    refresh(dto: RefreshTokenDto): Promise<{
        accessToken: string;
    }>;
    getMe(user: AuthUser): Promise<{
        id: string;
        email: string;
        fullName: string;
        phone: string | null;
        orgUnit: {
            id: string;
            name: string;
            code: string;
            level: number;
        } | null;
        roles: {
            id: string;
            name: string;
            code: string;
        }[];
        permissions: string[];
    }>;
}
