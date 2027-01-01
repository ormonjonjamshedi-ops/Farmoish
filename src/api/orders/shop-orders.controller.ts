import { Body, Controller, Get, Inject, Param, Post, Put } from '@nestjs/common';
import { AllowBlocked, Session, Shop, type CurrentSession } from '../access/decorators.js';
import { Answers } from './answers.js';
import { Changing } from './change.js';
import { Claims } from './claims.js';
import { Orders } from './read.js';
import { Sending } from './send.js';

/** A shop's own orders. Every route is for shops only, and looks only at the shop's own rows. */
@Controller('shop/orders')
@Shop()
export class ShopOrdersController {
  constructor(
    @Inject(Sending) private readonly sending: Sending,
    @Inject(Orders) private readonly orders: Orders,
    @Inject(Changing) private readonly changing: Changing,
    @Inject(Answers) private readonly answers: Answers,
    @Inject(Claims) private readonly claims: Claims,
  ) {}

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

  @Get(':id/draft')
  @AllowBlocked()
  draft(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.changing.draft(session.accountId, id);
  }

  @Put(':id')
  @AllowBlocked()
  change(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.changing.change(session.accountId, id, body);
  }

  @Post(':id/cancel')
  @AllowBlocked()
  cancel(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.answers.cancel(session.accountId, id, body);
  }

  @Post(':id/confirm')
  @AllowBlocked()
  confirm(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.answers.confirm('shop', session.accountId, id, body);
  }

  @Post(':id/claim')
  @AllowBlocked()
  claim(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.claims.claim(session.accountId, id, body);
  }

  @Post()
  send(@Session() session: CurrentSession, @Body() body: unknown) {
    return this.sending.send(session.accountId, body);
  }
}
