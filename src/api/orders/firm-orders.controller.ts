import { Controller, Get, Inject, Param } from '@nestjs/common';
import { AllowBlocked, Firm, Session, type CurrentSession } from '../access/decorators.js';
import { Orders } from './read.js';

/** The orders sent to a firm. Every route is for firms only; a blocked one still finishes its orders. */
@Controller('firm/orders')
@Firm()
@AllowBlocked()
export class FirmOrdersController {
  constructor(@Inject(Orders) private readonly orders: Orders) {}

  @Get()
  list(@Session() session: CurrentSession) {
    return this.orders.list('firm', session.accountId);
  }

  @Get(':id')
  one(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.orders.one('firm', session.accountId, id);
  }
}
