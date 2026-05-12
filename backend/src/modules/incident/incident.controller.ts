import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { mkdirSync } from 'fs';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import type { Request } from 'express';
import { IncidentService } from './incident.service';
import {
  AddCommentDto,
  AssignIncidentDto,
  CreateIncidentDto,
  IncidentFilterDto,
  ResolveIncidentDto,
  TakeIncidentDto,
  TransferGroupDto,
  TransitionIncidentDto,
  UpdateIncidentDto,
} from './dto/incident.dto';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

/** Danh sách MIME type được phép tải lên */
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain', 'text/csv',
  'application/zip', 'application/x-zip-compressed',
]);

/** Cấu hình multer disk storage cho incident attachments — lấy incidentId từ req.params */
const INCIDENT_MULTER_OPTIONS = {
  storage: diskStorage({
    destination: (req: Request, _file: Express.Multer.File, cb: (err: Error | null, dest: string) => void) => {
      const incidentId = req.params['id'];
      if (!incidentId) {
        cb(new Error('Thiếu id incident'), '');
        return;
      }
      const dir = `${process.cwd()}/uploads/incidents/${incidentId}`;
      mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req: unknown, file: Express.Multer.File, cb: (err: Error | null, name: string) => void) => {
      const ext = extname(file.originalname);
      cb(null, `${randomUUID()}${ext}`);
    },
  }),
  fileFilter: (_req: unknown, file: Express.Multer.File, cb: (err: Error | null, accept: boolean) => void) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestException(`Loại file không được hỗ trợ: ${file.mimetype}`), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
};

@ApiTags('Incidents')
@Controller('incidents')
export class IncidentController {
  constructor(private readonly incidentService: IncidentService) {}

  @Get()
  @RequirePermission('incident', 'read')
  @ApiOperation({ summary: 'Lấy danh sách sự cố (có bộ lọc và phân trang)' })
  findAll(@Query() filters: IncidentFilterDto, @CurrentUser() user: AuthUser) {
    return this.incidentService.findAll(filters, user.id);
  }

  @Post()
  @RequirePermission('incident', 'create')
  @ApiOperation({ summary: 'Tạo sự cố mới' })
  create(@Body() dto: CreateIncidentDto, @CurrentUser() user: AuthUser) {
    return this.incidentService.create(dto, user.id);
  }

  @Get(':id')
  @RequirePermission('incident', 'read')
  @ApiOperation({ summary: 'Lấy chi tiết sự cố' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.incidentService.findOne(id, user.id);
  }

  @Get(':id/available-actions')
  @RequirePermission('incident', 'read')
  @ApiOperation({ summary: 'Lấy danh sách hành động khả dụng tại trạng thái hiện tại — dùng để render nút trên UI' })
  getAvailableActions(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.incidentService.getAvailableActionsForUser(id, user.id);
  }

  @Patch(':id')
  @RequirePermission('incident', 'update')
  @ApiOperation({ summary: 'Cập nhật thông tin sự cố' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateIncidentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.update(id, dto, user.id);
  }

  @Patch(':id/assign')
  @RequirePermission('incident', 'assign')
  @ApiOperation({ summary: 'Phân công sự cố cho nhóm/người xử lý' })
  assign(
    @Param('id') id: string,
    @Body() dto: AssignIncidentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.assign(id, dto, user.id);
  }

  @Post(':id/take')
  @RequirePermission('incident', 'update')
  @ApiOperation({ summary: 'Cán bộ tiếp nhận xử lý — tự phân công cho mình, chuyển IN_PROGRESS' })
  take(
    @Param('id') id: string,
    @Body() dto: TakeIncidentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.take(id, dto, user.id);
  }

  @Post(':id/transfer')
  @RequirePermission('incident', 'update')
  @ApiOperation({ summary: 'Chuyển nhóm xử lý sang nhóm khác' })
  transferGroup(
    @Param('id') id: string,
    @Body() dto: TransferGroupDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.transferGroup(id, dto, user.id);
  }

  @Post(':id/transition')
  @RequirePermission('incident', 'update')
  @ApiOperation({ summary: 'Chuyển trạng thái sự cố (dựa trên cấu hình workflow)' })
  transition(
    @Param('id') id: string,
    @Body() dto: TransitionIncidentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.transition(id, dto, user.id);
  }

  @Post(':id/resolve')
  @RequirePermission('incident', 'resolve')
  @ApiOperation({ summary: 'Đánh dấu sự cố đã giải quyết' })
  resolve(
    @Param('id') id: string,
    @Body() dto: ResolveIncidentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.resolve(id, dto, user.id);
  }

  @Post(':id/comments')
  @RequirePermission('incident', 'comment')
  @ApiOperation({ summary: 'Thêm bình luận vào sự cố' })
  addComment(
    @Param('id') id: string,
    @Body() dto: AddCommentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentService.addComment(id, dto, user.id);
  }

  @Get(':id/audit')
  @RequirePermission('incident', 'read')
  @ApiOperation({ summary: 'Xem lịch sử thay đổi của sự cố' })
  getAuditLog(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.incidentService.getAuditLog(id, user.id);
  }

  @Post(':id/attachments')
  @RequirePermission('incident', 'comment')
  @ApiOperation({ summary: 'Tải lên file đính kèm cho sự cố' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', INCIDENT_MULTER_OPTIONS))
  async uploadAttachment(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file) throw new BadRequestException('Vui lòng chọn file để tải lên');
    return this.incidentService.uploadAttachment(id, file, user.id);
  }

  @Delete(':id/attachments/:attachmentId')
  @RequirePermission('incident', 'comment')
  @ApiOperation({ summary: 'Xóa file đính kèm của sự cố' })
  async deleteAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    await this.incidentService.deleteAttachment(id, attachmentId, user.id);
    return { deleted: true };
  }

  @Get(':id/attachments/:attachmentId')
  @RequirePermission('incident', 'read')
  @ApiOperation({ summary: 'Tải xuống file đính kèm' })
  async downloadAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<StreamableFile> {
    const { absolutePath, fileName, mimeType } = await this.incidentService.getAttachmentFile(
      id,
      attachmentId,
      user.id,
    );
    const stream = createReadStream(absolutePath);
    const disposition = IncidentController.buildAttachmentContentDisposition(fileName);
    return new StreamableFile(stream, {
      type: mimeType || 'application/octet-stream',
      disposition,
    });
  }

  /** Content-Disposition an toàn với tên file Unicode (RFC 5987) */
  private static buildAttachmentContentDisposition(fileName: string): string {
    const asciiFallback = fileName.replace(/[^\x20-\x7E]/g, '_') || 'download';
    const encoded = encodeURIComponent(fileName);
    return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
  }
}
