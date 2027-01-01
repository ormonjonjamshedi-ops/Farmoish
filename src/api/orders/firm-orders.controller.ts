import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { AllowBlocked, Firm, Session, type CurrentSession } from '../access/decorators.js';
import { Answers } from './answers.js';
import { Claims } from './claims.js';
import { Orders } from './read.js';

/** The orders sent to a firm. Every route is for firms only; a blocked one still finishes its orders. */
@Controller('firm/orders')
@Firm()
@AllowBlocked()
export class FirmOrdersController {
  constructor(@Inject(Orders) private readonly orders: Orders, @Inject(Answers) private readonly answers: Answers,
    @Inject(Claims) private readonly claims: Claims) {}

  @Get()
  list(@Session() session: CurrentSession) {
    return this.orders.list('firm', session.accountId);
  }

  @Get(':id')
  one(@Session() session: CurrentSession, @Param('id') id: string) {
    return this.orders.one('firm', session.accountId, id);
  }

  @Post(':id/accept')
  accept(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.answers.accept(session.accountId, id, body);
  }

  @Post(':id/day')
  day(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.answers.day(session.accountId, id, body);
  }

  @Post(':id/confirm')
  confirm(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.answers.confirm('firm', session.accountId, id, body);
  }

  @Post(':id/claim/accept')
  acceptClaim(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.claims.accept(session.accountId, id, body);
  }

  @Post(':id/claim/reject')
  rejectClaim(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.claims.reject(session.accountId, id, body);
  }

  @Post(':id/return')
  giveBack(@Session() session: CurrentSession, @Param('id') id: string, @Body() body: unknown) {
    return this.answers.giveBack(session.accountId, id, body);
  }
}
