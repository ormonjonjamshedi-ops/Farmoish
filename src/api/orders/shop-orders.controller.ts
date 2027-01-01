import { Body, Controller, Inject, Post } from '@nestjs/common';
import { Session, Shop, type CurrentSession } from '../access/decorators.js';
import { Sending } from './send.js';

/** A shop's own orders. Every route is for shops only, and looks only at the shop's own rows. */
@Controller('shop/orders')
@Shop()
export class ShopOrdersController {
  constructor(@Inject(Sending) private readonly sending: Sending) {}

  @Post()
  send(@Session() session: CurrentSession, @Body() body: unknown) {
    return this.sending.send(session.accountId, body);
  }
}
