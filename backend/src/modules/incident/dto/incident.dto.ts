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
  @ApiProperty({ example: 'Core Banking bi loi dang nhap' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }) => (value as string)?.trim())
  title: string = '';

  @ApiProperty({ example: 'Nguoi dung khong the dang nhap vao he thong Core Banking tu 10h sang.' })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (value as string)?.trim())
  description: string = '';

  @ApiProperty({ description: 'Ma muc do anh huong (doc tu lookup_values GROUP=IMPACT_LEVEL)', example: 'HIGH' })
  @IsString()
  @IsNotEmpty()
  impactCode: string = '';

  @ApiProperty({ description: 'Ma muc do khan cap (doc tu lookup_values GROUP=URGENCY_LEVEL)', example: 'HIGH' })
  @IsString()
  @IsNotEmpty()
  urgencyCode: string = '';

  @ApiProperty({ description: 'Ma danh muc su co (doc tu lookup_values GROUP=CATEGORY)', example: 'CORE_BANKING' })
  @IsString()
  @IsNotEmpty()
  categoryCode: string = '';

  @ApiPropertyOptional({ description: 'UUID nhom duoc phan cong xu ly' })
  @IsOptional()
  @IsUUID()
  assignedGroupId?: string;
}

export class UpdateIncidentDto extends PartialType(CreateIncidentDto) {}

export class AssignIncidentDto {
  @ApiProperty({ description: 'UUID nhom duoc phan cong' })
  @IsUUID()
  assignedGroupId: string = '';

  @ApiPropertyOptional({ description: 'UUID ca nhan duoc phan cong' })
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
  @ApiProperty({ description: 'Trang thai moi muon chuyen den', example: 'IN_PROGRESS' })
  @IsString()
  @IsNotEmpty()
  toStatus: string = '';

  @ApiPropertyOptional({ description: 'Ghi chu ly do chuyen trang thai' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class ResolveIncidentDto {
  @ApiProperty({ description: 'Ghi chu ket qua giai quyet' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  resolutionNote: string = '';
}

export class TakeIncidentDto {
  @ApiPropertyOptional({ description: 'Ghi chu khi tiep nhan xu ly' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class TransferGroupDto {
  @ApiProperty({ description: 'UUID nhom moi chuyen sang' })
  @IsUUID()
  groupId: string = '';

  @ApiPropertyOptional({ description: 'Ly do chuyen nhom' })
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

  @ApiPropertyOptional({ description: 'True = ghi chu noi bo, user bao cao khong thay' })
  @IsOptional()
  isInternal?: boolean;
}

/** Action kha dung de hien thi button tren UI — tra ve tu getAvailableActionsForUser */
export class AvailableActionDto {
  @ApiProperty({ enum: ['TRANSITION', 'TAKE', 'TRANSFER'] })
  type: 'TRANSITION' | 'TAKE' | 'TRANSFER' = 'TRANSITION';

  @ApiPropertyOptional({ description: 'Trang thai dich khi type=TRANSITION hoac TAKE' })
  toStatus?: string;

  @ApiProperty({ description: 'Nhan hien thi (lay tu workflow_config.label hoac dinh nghia san)' })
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
