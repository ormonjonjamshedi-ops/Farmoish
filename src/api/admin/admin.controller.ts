import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { Admin } from '../access/decorators.js';
import { AdminQueries } from './queries.js';

@Controller('admin')
@Admin()
export class AdminController {
  constructor(@Inject(AdminQueries) private readonly queries: AdminQueries) {}

  @Get('accounts')
  list(@Query('status') status: unknown) {
    return this.queries.list(status);
  }

  @Get('accounts/:id')
  details(@Param('id') id: string) {
    return this.queries.details(id);
  }
}
