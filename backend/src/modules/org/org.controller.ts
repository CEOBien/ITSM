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
  @ApiOperation({ summary: 'Lay danh sach don vi to chuc' })
  findAll() {
    return this.orgService.findAll();
  }

  @Get('tree')
  @ApiOperation({ summary: 'Lay cay to chuc phan cap' })
  getTree() {
    return this.orgService.getTree();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lay chi tiet don vi' })
  findOne(@Param('id') id: string) {
    return this.orgService.findOne(id);
  }
}
