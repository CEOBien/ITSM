import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

/**
 * Query GET /users — phan trang + tim kiem (search phai nam trong DTO de ValidationPipe whitelist chap nhan)
 */
export class UserListQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Lọc theo email hoặc họ tên (không phân biệt hoa thường)' })
  @IsOptional()
  @IsString()
  search?: string;
}
