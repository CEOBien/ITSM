import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class CreateArticleDto {
  @ApiProperty()
  @IsString() @IsNotEmpty() @MaxLength(255)
  @Transform(({ value }) => (value as string)?.trim())
  title: string = '';

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(500)
  summary?: string;

  @ApiProperty({ description: 'Nội dung bài viết (Markdown)' })
  @IsString() @IsNotEmpty()
  content: string = '';

  @ApiPropertyOptional()
  @IsOptional() @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'HOW_TO | FAQ | TROUBLESHOOT | POLICY | KNOWN_ERROR' })
  @IsOptional() @IsString()
  type?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @IsString({ each: true })
  tags?: string[];
}

export class UpdateArticleDto extends PartialType(CreateArticleDto) {}

export class TransitionArticleDto {
  @ApiProperty({ description: 'REVIEW | PUBLISHED | ARCHIVED | DRAFT' })
  @IsString() @IsNotEmpty()
  toStatus: string = '';

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(500)
  note?: string;
}

export class FeedbackDto {
  @ApiProperty()
  @IsBoolean()
  helpful: boolean = true;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(500)
  comment?: string;
}

export class ArticleFilterDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  type?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  tag?: string;
}

export class CreateCategoryDto {
  @ApiProperty()
  @IsString() @IsNotEmpty() @MaxLength(100)
  name: string = '';

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(300)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(50)
  icon?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsUUID()
  parentId?: string;
}
