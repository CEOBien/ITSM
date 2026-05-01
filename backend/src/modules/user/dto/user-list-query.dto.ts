import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

/**
 * Query GET /users — phan trang + tim kiem (search phai nam trong DTO de ValidationPipe whitelist chap nhan)
 */
export class UserListQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Loc theo email hoac ho ten (khong phan biet hoa thuong)' })
  @IsOptional()
  @IsString()
  search?: string;
}
