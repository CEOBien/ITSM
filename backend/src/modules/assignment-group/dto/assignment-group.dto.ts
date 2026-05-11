import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

/** Chuỗi rỗng / null -> undefined để @IsOptional() bỏ qua validator tiếp theo */
function emptyToUndefined({ value }: { value: unknown }): unknown {
  if (value === '' || value === null || value === undefined) return undefined;
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateAssignmentGroupDto {
  @ApiProperty({ example: 'Nhóm Hỗ trợ L1' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name!: string;

  @ApiProperty({ example: 'SD_L1', description: 'Mã nhóm — backend sẽ chuẩn hóa IN HOA' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  code!: string;

  @ApiPropertyOptional()
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ description: 'Hộp thư nhóm (tùy chọn)' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEmail()
  email?: string;
}

export class UpdateAssignmentGroupDto {
  @ApiPropertyOptional()
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional()
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEmail()
  email?: string;
}

export class AddMemberDto {
  @ApiProperty({ description: 'UUID người dùng cần thêm vào nhóm' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsUUID()
  userId!: string;

  @ApiPropertyOptional({ enum: ['MEMBER', 'LEAD'], default: 'MEMBER' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(['MEMBER', 'LEAD'])
  role?: string;
}

export class UpdateGroupMemberRoleDto {
  @ApiProperty({ enum: ['MEMBER', 'LEAD'] })
  @IsIn(['MEMBER', 'LEAD'])
  role!: string;
}
