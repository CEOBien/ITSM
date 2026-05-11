import {
  Body, Controller, Delete, Get, Param, Patch, Post, Put, Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { KnowledgeService } from './knowledge.service';
import {
  ArticleFilterDto, CreateArticleDto, CreateCategoryDto,
  FeedbackDto, TransitionArticleDto, UpdateArticleDto,
} from './dto/knowledge.dto';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Knowledge')
@Controller('knowledge')
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  // ─── Categories ────────────────────────────────────────────────

  @Get('categories')
  @RequirePermission('knowledge', 'read')
  @ApiOperation({ summary: 'Lấy danh mục tri thức' })
  getCategories() {
    return this.knowledgeService.getCategories();
  }

  @Post('categories')
  @RequirePermission('knowledge', 'manage')
  @ApiOperation({ summary: 'Tạo danh mục mới' })
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.knowledgeService.createCategory(dto);
  }

  @Patch('categories/:id')
  @RequirePermission('knowledge', 'manage')
  @ApiOperation({ summary: 'Cập nhật danh mục' })
  updateCategory(@Param('id') id: string, @Body() dto: Partial<CreateCategoryDto>) {
    return this.knowledgeService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @RequirePermission('knowledge', 'manage')
  @ApiOperation({ summary: 'Xóa danh mục (chỉ khi không còn bài viết)' })
  deleteCategory(@Param('id') id: string) {
    return this.knowledgeService.deleteCategory(id);
  }

  // ─── Articles ──────────────────────────────────────────────────

  @Get()
  @RequirePermission('knowledge', 'read')
  @ApiOperation({ summary: 'Lấy danh sách bài viết tri thức' })
  async findAll(@Query() filters: ArticleFilterDto, @CurrentUser() user: AuthUser) {
    // Xác định viewerRole dựa trên quyền thực tế:
    // - Có knowledge:review hoặc knowledge:manage → thấy mọi trạng thái (author/admin)
    // - Chỉ có knowledge:read/write → chỉ thấy PUBLISHED
    let viewerRole: 'author' | 'reader' = 'reader';
    if (user) {
      const permissions = await this.knowledgeService.getUserPermissions(user.id);
      const canReview = permissions.has('knowledge:review:all') || permissions.has('knowledge:review:group');
      const canManage = permissions.has('knowledge:manage:all');
      const canWrite  = permissions.has('knowledge:write:all') || permissions.has('knowledge:write:group');
      // Reviewer/Manager/Writer thấy mọi bài (để quản lý / gửi duyệt)
      // L1/end_user/viewer chỉ có knowledge:read → reader (chỉ thấy PUBLISHED)
      if (canReview || canManage || canWrite) viewerRole = 'author';
    }
    return this.knowledgeService.findAll(filters, viewerRole);
  }

  @Post()
  @RequirePermission('knowledge', 'write')
  @ApiOperation({ summary: 'Tạo bài viết mới (lưu nháp)' })
  create(@Body() dto: CreateArticleDto, @CurrentUser() user: AuthUser) {
    return this.knowledgeService.create(dto, user.id);
  }

  @Get('suggest')
  @RequirePermission('knowledge', 'read')
  @ApiOperation({ summary: 'Gợi ý bài viết theo từ khoá' })
  suggest(@Query('q') q: string) {
    return this.knowledgeService.getSuggested(q ?? '');
  }

  @Get(':id')
  @RequirePermission('knowledge', 'read')
  @ApiOperation({ summary: 'Xem chi tiết bài viết' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.knowledgeService.findOne(id, user?.id);
  }

  @Patch(':id')
  @RequirePermission('knowledge', 'write')
  @ApiOperation({ summary: 'Cập nhật bài viết' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateArticleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.knowledgeService.update(id, dto, user.id);
  }

  @Post(':id/transition')
  @RequirePermission('knowledge', 'write')
  @ApiOperation({ summary: 'Chuyển trạng thái bài viết (DRAFT → REVIEW → PUBLISHED → ARCHIVED)' })
  transition(
    @Param('id') id: string,
    @Body() dto: TransitionArticleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.knowledgeService.transition(id, dto, user.id);
  }

  @Get(':id/versions')
  @RequirePermission('knowledge', 'read')
  @ApiOperation({ summary: 'Xem lịch sử phiên bản bài viết' })
  getVersions(@Param('id') id: string) {
    return this.knowledgeService.getVersions(id);
  }

  @Post(':id/feedback')
  @RequirePermission('knowledge', 'read')
  @ApiOperation({ summary: 'Đánh giá bài viết (hữu ích / không hữu ích)' })
  feedback(
    @Param('id') id: string,
    @Body() dto: FeedbackDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.knowledgeService.submitFeedback(id, user.id, dto);
  }
}
