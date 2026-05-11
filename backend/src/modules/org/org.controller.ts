import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrgService } from './org.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Org Units')
@UseGuards(JwtAuthGuard)
@Controller('org-units')
export class OrgController {
  constructor(private readonly orgService: OrgService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách đơn vị tổ chức' })
  findAll() {
    return this.orgService.findAll();
  }

  @Get('tree')
  @ApiOperation({ summary: 'Lấy cây tổ chức phân cấp' })
  getTree() {
    return this.orgService.getTree();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết đơn vị' })
  findOne(@Param('id') id: string) {
    return this.orgService.findOne(id);
  }
}
