import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChangeService } from './change.service';
import {
  AddChangeCommentDto,
  ChangeAvailableActionDto,
  ChangeFilterDto,
  CompleteChangeDto,
  CreateChangeDto,
  ScheduleChangeDto,
  UpdateChangeDto,
  VoteChangeDto,
} from './dto/change.dto';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Changes')
@Controller('changes')
export class ChangeController {
  constructor(private readonly changeService: ChangeService) {}

  @Get()
  @RequirePermission('change', 'read')
  @ApiOperation({ summary: 'Lấy danh sách yêu cầu thay đổi' })
  findAll(@Query() filters: ChangeFilterDto, @CurrentUser() user: AuthUser) {
    return this.changeService.findAll(filters, user.id);
  }

  @Post()
  @RequirePermission('change', 'create')
  @ApiOperation({ summary: 'Tạo yêu cầu thay đổi mới' })
  create(@Body() dto: CreateChangeDto, @CurrentUser() user: AuthUser) {
    return this.changeService.create(dto, user.id);
  }

  @Get('calendar')
  @RequirePermission('change', 'read')
  @ApiOperation({ summary: 'Lấy lịch triển khai thay đổi theo khoảng thời gian' })
  getCalendar(@Query('from') from: string, @Query('to') to: string, @CurrentUser() user: AuthUser) {
    return this.changeService.getCalendar(from, to, user.id);
  }

  @Get(':id')
  @RequirePermission('change', 'read')
  @ApiOperation({ summary: 'Lấy chi tiết yêu cầu thay đổi' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.changeService.findOne(id, user.id);
  }

  @Get(':id/available-actions')
  @RequirePermission('change', 'read')
  @ApiOperation({ summary: 'Lấy danh sách hành động khả dụng tại trạng thái hiện tại của CR' })
  getAvailableActions(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<ChangeAvailableActionDto[]> {
    return this.changeService.getAvailableActionsForUser(id, user.id);
  }

  @Patch(':id')
  @RequirePermission('change', 'update')
  @ApiOperation({ summary: 'Cập nhật CR (chỉ được khi DRAFT)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateChangeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.changeService.update(id, dto, user.id);
  }

  @Post(':id/submit')
  @RequirePermission('change', 'submit')
  @ApiOperation({ summary: 'Nộp CR để CAB xem xét' })
  submit(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.changeService.submit(id, user.id);
  }

  @Post(':id/vote')
  @RequirePermission('change', 'approve')
  @ApiOperation({ summary: 'CAB member bỏ phiếu phê duyệt hoặc từ chối CR' })
  vote(
    @Param('id') id: string,
    @Body() dto: VoteChangeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.changeService.vote(id, dto, user.id);
  }

  @Post(':id/schedule')
  @RequirePermission('change', 'schedule')
  @ApiOperation({ summary: 'Lên lịch triển khai' })
  schedule(
    @Param('id') id: string,
    @Body() dto: ScheduleChangeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.changeService.schedule(id, dto, user.id);
  }

  @Post(':id/implement')
  @RequirePermission('change', 'implement')
  @ApiOperation({ summary: 'Bắt đầu triển khai thay đổi' })
  implement(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.changeService.implement(id, user.id);
  }

  @Post(':id/complete')
  @RequirePermission('change', 'complete')
  @ApiOperation({ summary: 'Hoàn thành thay đổi' })
  complete(
    @Param('id') id: string,
    @Body() dto: CompleteChangeDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.changeService.complete(id, dto, user.id);
  }

  @Post(':id/comments')
  @RequirePermission('change', 'comment')
  @ApiOperation({ summary: 'Thêm bình luận vào CR' })
  addComment(
    @Param('id') id: string,
    @Body() dto: AddChangeCommentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.changeService.addComment(id, dto, user.id);
  }

  @Get(':id/audit')
  @RequirePermission('change', 'read')
  @ApiOperation({ summary: 'Xem lịch sử thay đổi của CR' })
  getAuditLog(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.changeService.getAuditLog(id, user.id);
  }
}
