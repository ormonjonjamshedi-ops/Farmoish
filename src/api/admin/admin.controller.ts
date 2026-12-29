import { Body, Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { Admin } from '../access/decorators.js';
import { Decisions } from './decisions.js';
import { AdminQueries } from './queries.js';

@Controller('admin')
@Admin()
export class AdminController {
  constructor(
    @Inject(AdminQueries) private readonly queries: AdminQueries,
    @Inject(Decisions) private readonly decisions: Decisions,
  ) {}

  @Get('accounts')
  list(@Query('status') status: unknown) {
    return this.queries.list(status);
  }

  @Get('accounts/:id')
  details(@Param('id') id: string) {
    return this.queries.details(id);
  }

  @Post('accounts/:id/approve')
  approve(@Param('id') id: string, @Body() body: unknown) {
    return this.decisions.approve(id, body);
  }

  @Post('accounts/:id/reject')
  reject(@Param('id') id: string, @Body() body: unknown) {
    return this.decisions.reject(id, body);
  }

  @Post('firms')
  addFirm(@Body() body: unknown) {
    return this.decisions.addFirm(body);
  }
}
