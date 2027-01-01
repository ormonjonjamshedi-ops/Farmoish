import { Body, Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { Admin } from '../access/decorators.js';
import { Blocking } from './blocking.js';
import { Decisions } from './decisions.js';
import { Months } from './months.js';
import { AdminQueries } from './queries.js';
import { Resend } from './resend.js';

@Controller('admin')
@Admin()
export class AdminController {
  constructor(
    @Inject(AdminQueries) private readonly queries: AdminQueries,
    @Inject(Decisions) private readonly decisions: Decisions,
    @Inject(Resend) private readonly again: Resend,
    @Inject(Blocking) private readonly blocking: Blocking,
    @Inject(Months) private readonly months: Months,
  ) {}

  @Get('accounts')
  list(@Query('status') status: unknown) {
    return this.queries.list(status);
  }

  @Get('accounts/:id')
  details(@Param('id') id: string) {
    return this.queries.details(id);
  }

  @Get('accounts/:id/products')
  products(@Param('id') id: string) {
    return this.queries.products(id);
  }

  @Get('accounts/:id/months')
  numbers(@Param('id') id: string) {
    return this.months.of(id);
  }

  @Post('accounts/:id/approve')
  approve(@Param('id') id: string, @Body() body: unknown) {
    return this.decisions.approve(id, body);
  }

  @Post('accounts/:id/reject')
  reject(@Param('id') id: string, @Body() body: unknown) {
    return this.decisions.reject(id, body);
  }

  @Post('accounts/:id/resend')
  resend(@Param('id') id: string) {
    return this.again.run(id);
  }

  @Post('accounts/:id/block')
  block(@Param('id') id: string, @Body() body: unknown) {
    return this.blocking.block(id, body);
  }

  @Post('accounts/:id/unblock')
  unblock(@Param('id') id: string) {
    return this.blocking.unblock(id);
  }

  @Post('firms')
  addFirm(@Body() body: unknown) {
    return this.decisions.addFirm(body);
  }
}
