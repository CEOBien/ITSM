import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class CreateChangeDto {
  @ApiProperty({ example: 'Nang cap Core Banking len phien ban 5.2' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }) => (value as string)?.trim())
  title: string = '';

  @ApiProperty({ example: 'Mo ta chi tiet thay doi...' })
  @IsString()
  @IsNotEmpty()
  description: string = '';

  @ApiProperty({ description: 'Loai change (doc tu CHANGE_TYPE lookup)', example: 'NORMAL' })
  @IsString()
  @IsNotEmpty()
  typeCode: string = '';

  @ApiProperty({ description: 'Muc do rui ro (doc tu RISK_LEVEL lookup)', example: 'MEDIUM' })
  @IsString()
  @IsNotEmpty()
  riskLevel: string = '';

  @ApiProperty({ description: 'Ke hoach hoan nguyen neu that bai' })
  @IsString()
  @IsNotEmpty()
  rollbackPlan: string = '';

  @ApiProperty({ description: 'Ke hoach trien khai chi tiet' })
  @IsString()
  @IsNotEmpty()
  implementationPlan: string = '';

  @ApiPropertyOptional({ description: 'UUID don vi phu trach' })
  @IsOptional()
  @IsUUID()
  orgUnitId?: string;

  @ApiPropertyOptional({ description: 'Thoi diem du kien trien khai', example: '2026-04-20T10:00:00Z' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}

export class UpdateChangeDto extends PartialType(CreateChangeDto) {}

export class VoteChangeDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'], description: 'Ket qua vote' })
  @IsString()
  @IsNotEmpty()
  vote: 'APPROVE' | 'REJECT' = 'APPROVE';

  @ApiPropertyOptional({ description: 'Ghi chu ly do' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class ScheduleChangeDto {
  @ApiProperty({ description: 'Thoi diem trien khai', example: '2026-04-20T10:00:00Z' })
  @IsDateString()
  scheduledAt: string = '';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class CompleteChangeDto {
  @ApiPropertyOptional({ description: 'Ghi chu ket qua trien khai' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class AddChangeCommentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  @Transform(({ value }) => (value as string)?.trim())
  content: string = '';
}

export class ChangeFilterDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  typeCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  riskLevel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  createdBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

export class ChangeAvailableActionDto {
  @ApiPropertyOptional({ description: 'Trang thai dich cua transition' })
  toStatus?: string;

  @ApiPropertyOptional({ description: 'Nhan hien thi action' })
  label?: string;
}
