import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class CreateIncidentDto {
  @ApiProperty({ example: 'Core Banking bị lỗi đăng nhập' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }) => (value as string)?.trim())
  title: string = '';

  @ApiProperty({ example: 'Người dùng không thể đăng nhập vào hệ thống Core Banking từ 10h sáng.' })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (value as string)?.trim())
  description: string = '';

  @ApiProperty({ description: 'Mã mức độ ảnh hưởng (đọc từ lookup_values GROUP=IMPACT_LEVEL)', example: 'HIGH' })
  @IsString()
  @IsNotEmpty()
  impactCode: string = '';

  @ApiProperty({ description: 'Mã mức độ khẩn cấp (đọc từ lookup_values GROUP=URGENCY_LEVEL)', example: 'HIGH' })
  @IsString()
  @IsNotEmpty()
  urgencyCode: string = '';

  @ApiProperty({ description: 'Mã danh mục sự cố (đọc từ lookup_values GROUP=CATEGORY)', example: 'CORE_BANKING' })
  @IsString()
  @IsNotEmpty()
  categoryCode: string = '';

  @ApiPropertyOptional({ description: 'UUID nhóm được phân công xử lý' })
  @IsOptional()
  @IsUUID()
  assignedGroupId?: string;
}

export class UpdateIncidentDto extends PartialType(CreateIncidentDto) {}

export class AssignIncidentDto {
  @ApiProperty({ description: 'UUID nhóm được phân công' })
  @IsUUID()
  assignedGroupId: string = '';

  @ApiPropertyOptional({ description: 'UUID cá nhân được phân công' })
  @IsOptional()
  @IsUUID()
  assignedUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class TransitionIncidentDto {
  @ApiProperty({ description: 'Trạng thái mới muốn chuyển đến', example: 'IN_PROGRESS' })
  @IsString()
  @IsNotEmpty()
  toStatus: string = '';

  @ApiPropertyOptional({ description: 'Ghi chú lý do chuyển trạng thái' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class ResolveIncidentDto {
  @ApiProperty({ description: 'Ghi chú kết quả giải quyết' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  resolutionNote: string = '';
}

export class TakeIncidentDto {
  @ApiPropertyOptional({ description: 'Ghi chú khi tiếp nhận xử lý' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class TransferGroupDto {
  @ApiProperty({ description: 'UUID nhóm mới chuyển sang' })
  @IsUUID()
  groupId: string = '';

  @ApiPropertyOptional({ description: 'Lý do chuyển nhóm' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class AddCommentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  @Transform(({ value }) => (value as string)?.trim())
  content: string = '';

  @ApiPropertyOptional({ description: 'True = ghi chú nội bộ, người báo cáo không thấy' })
  @IsOptional()
  isInternal?: boolean;
}

/** Action khả dụng để hiển thị nút trên UI — trả về từ getAvailableActionsForUser */
export class AvailableActionDto {
  @ApiProperty({ enum: ['TRANSITION', 'TAKE', 'TRANSFER'] })
  type: 'TRANSITION' | 'TAKE' | 'TRANSFER' = 'TRANSITION';

  @ApiPropertyOptional({ description: 'Trạng thái đích khi type=TRANSITION hoặc TAKE' })
  toStatus?: string;

  @ApiProperty({ description: 'Nhãn hiển thị (lấy từ workflow_config.label hoặc định nghĩa sẵn)' })
  label: string = '';
}

export class IncidentFilterDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  priorityCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  assignedGroupId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  assignedUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}
