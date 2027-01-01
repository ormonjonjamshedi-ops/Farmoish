import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { AllowBlocked, Session, Shop, type CurrentSession } from '../access/decorators.js';
import { Orders } from './read.js';
import { Sending } from './send.js';

/** A shop's own orders. Every route is for shops only, and looks only at the shop's own rows. */
@Controller('shop/orders')
@Shop()
export class ShopOrdersController {
  constructor(@Inject(Sending) private readonly sending: Sending, @Inject(Orders) private readonly orders: Orders) {}

  @Get()
  @AllowBlocked()
  list(@Session() session: CurrentSession) {
    return this.orders.list('shop', session.accountId);
  }

  @Get(':id')
  @AllowBlocked()
  one(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.orders.one('shop', session.accountId, id);
  }

  @Post()
  send(@Session() session: CurrentSession, @Body() body: unknown) {
    return this.sending.send(session.accountId, body);
  }
}
