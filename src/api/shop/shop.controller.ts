import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { Session, Shop, type CurrentSession } from '../access/decorators.js';
import { ShopFirms } from './firms.js';

/** Everything a shop reads and does with the catalogue. Every route is for shops only (ADR-0009). */
@Controller('shop')
@Shop()
export class ShopController {
  constructor(@Inject(ShopFirms) private readonly firms: ShopFirms) {}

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
}
