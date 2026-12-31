import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { Session, Shop, type CurrentSession } from '../access/decorators.js';
import { Baskets } from './basket.js';
import { ShopFirms } from './firms.js';

/** Everything a shop reads and does with the catalogue. Every route is for shops only (ADR-0009). */
@Controller('shop')
@Shop()
export class ShopController {
  constructor(@Inject(ShopFirms) private readonly firms: ShopFirms, @Inject(Baskets) private readonly baskets: Baskets) {}

  @Get('firms')
  list(@Query('q') q: unknown) {
    return this.firms.list(q);
  }

  @Get('firms/:id')
  firm(@Param('id') id: string, @Query('q') q: unknown) {
    return this.firms.page(id, q);
  }

  @Get('firms/:id/by-code')
  byCode(@Param('id') id: string, @Query('code') code: unknown) {
    return this.firms.byCode(id, code);
  }

  @Get('products/:id')
  product(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.firms.product(session.accountId, id);
  }

  @Get('baskets')
  allBaskets(@Session() session: CurrentSession) {
    return this.baskets.list(session.accountId);
  }

  @Get('baskets/:firmId')
  basket(@Session() session: CurrentSession, @Param('firmId') firmId: string) {
    return this.baskets.one(session.accountId, firmId);
  }

  @Post('lines')
  add(@Session() session: CurrentSession, @Body() body: unknown) {
    return this.baskets.add(session.accountId, body);
  }

  @Put('lines/:id')
  change(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.baskets.change(session.accountId, id, body);
  }

  @Delete('lines/:id')
  remove(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.baskets.remove(session.accountId, id);
  }
}
