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
  @ApiProperty({ example: 'Nâng cấp Core Banking lên phiên bản 5.2' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }) => (value as string)?.trim())
  title: string = '';

  @ApiProperty({ example: 'Mô tả chi tiết thay đổi...' })
  @IsString()
  @IsNotEmpty()
  description: string = '';

  @ApiProperty({ description: 'Loại change (đọc từ CHANGE_TYPE lookup)', example: 'NORMAL' })
  @IsString()
  @IsNotEmpty()
  typeCode: string = '';

  @ApiProperty({ description: 'Mức độ rủi ro (đọc từ RISK_LEVEL lookup)', example: 'MEDIUM' })
  @IsString()
  @IsNotEmpty()
  riskLevel: string = '';

  @ApiProperty({ description: 'Kế hoạch hoàn nguyên nếu thất bại' })
  @IsString()
  @IsNotEmpty()
  rollbackPlan: string = '';

  @ApiProperty({ description: 'Kế hoạch triển khai chi tiết' })
  @IsString()
  @IsNotEmpty()
  implementationPlan: string = '';

  @ApiPropertyOptional({ description: 'UUID đơn vị phụ trách' })
  @IsOptional()
  @IsUUID()
  orgUnitId?: string;

  @ApiPropertyOptional({ description: 'Thời điểm dự kiến triển khai', example: '2026-04-20T10:00:00Z' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}

export class UpdateChangeDto extends PartialType(CreateChangeDto) {}

export class VoteChangeDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'], description: 'Kết quả vote' })
  @IsString()
  @IsNotEmpty()
  vote: 'APPROVE' | 'REJECT' = 'APPROVE';

  @ApiPropertyOptional({ description: 'Ghi chú lý do' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class ScheduleChangeDto {
  @ApiProperty({ description: 'Thời điểm triển khai', example: '2026-04-20T10:00:00Z' })
  @IsDateString()
  scheduledAt: string = '';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class CompleteChangeDto {
  @ApiPropertyOptional({ description: 'Ghi chú kết quả triển khai' })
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
  @ApiPropertyOptional({ description: 'Trạng thái đích của transition' })
  toStatus?: string;

  @ApiPropertyOptional({ description: 'Nhãn hiển thị action' })
  label?: string;
}
