import { IsOptional, IsString, IsDateString, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class AuditLogFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Loai entity: INCIDENT | CHANGE | USER' })
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional({ description: 'ID cua entity cu the' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ description: 'ID nguoi thuc hien hanh dong' })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional({ description: 'Loai hanh dong: CREATED | STATUS_CHANGED | ASSIGNED | ...' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ description: 'Tu ngay (ISO 8601)', example: '2026-01-01' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'Den ngay (ISO 8601)', example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({
    description: 'Dinh dang xuat: json (mac dinh) | csv | xlsx',
    enum: ['json', 'csv', 'xlsx'],
    default: 'json',
  })
  @IsOptional()
  @IsIn(['json', 'csv', 'xlsx'])
  @Type(() => String)
  format?: 'json' | 'csv' | 'xlsx';
}
