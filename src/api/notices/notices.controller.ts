import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { AllowBlocked, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import { field } from '../input.js';
import { Notices } from './notices.js';

@Controller('notices')
@SignedIn()
@AllowBlocked()
export class NoticesController {
  constructor(@Inject(Notices) private readonly notices: Notices) {}

  @Get()
  list(@Session() session: CurrentSession) {
    return this.notices.list(session.accountId);
  }

  @Post('read')
  read(@Session() session: CurrentSession, @Body() body: unknown) {
    return this.notices.read(session.accountId, String(field(body, 'lastId') ?? ''));
  }
}
