import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@bank.com' })
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @Transform(({ value }) => (value as string)?.trim().toLowerCase())
  email: string = '';

  @ApiProperty({ example: 'Admin@123456' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  password: string = '';
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  refreshToken: string = '';
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string = '';

  @ApiProperty()
  refreshToken: string = '';

  @ApiProperty()
  user: {
    id: string;
    email: string;
    fullName: string;
    orgUnitId: string | null;
    permissions: string[];
  } = { id: '', email: '', fullName: '', orgUnitId: null, permissions: [] };
}
