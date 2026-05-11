import { IsOptional, IsString, IsDateString, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class AuditLogFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Loại entity: INCIDENT | CHANGE | USER' })
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional({ description: 'ID của entity cụ thể' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ description: 'ID người thực hiện hành động' })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional({ description: 'Loại hành động: CREATED | STATUS_CHANGED | ASSIGNED | ...' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ description: 'Từ ngày (ISO 8601)', example: '2026-01-01' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'Đến ngày (ISO 8601)', example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({
    description: 'Định dạng xuất: json (mặc định) | csv | xlsx',
    enum: ['json', 'csv', 'xlsx'],
    default: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'csv', 'xlsx'])
  @Type(() => String)
  format?: 'json' | 'csv' | 'xlsx';
}
