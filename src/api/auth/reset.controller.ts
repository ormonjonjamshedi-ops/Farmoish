import { acceptablePassword } from '@farmoish/contracts';
import { Body, Controller, Inject, Post, Req, Res } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { Public } from '../access/decorators.js';
import { CodesService } from '../codes/codes.service.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field, langFrom, phoneFrom } from '../input.js';
import { Tickets } from '../register/tickets.js';
import { DB } from '../tokens.js';
import { LoginAttempts } from './attempts.js';
import { hashPassword } from './passwords.js';
import { PasswordReset } from './reset.js';
import { Sessions } from './sessions.js';

@Controller('auth/reset')
export class ResetController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CodesService) private readonly codes: CodesService,
    @Inject(Tickets) private readonly tickets: Tickets,
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(LoginAttempts) private readonly attempts: LoginAttempts,
    @Inject(PasswordReset) private readonly reset: PasswordReset,
  ) {}

  @Post('verify')
  @Public()
  async verify(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const phone = phoneFrom(body);
    await this.codes.check(phone, 'reset', field(body, 'code'));
    // No SMS went to a number without an account, so even a lucky guess reads as a wrong code.
    if (!(await this.reset.account(phone))) throw new ApiError(400, 'P03', { field: 'code' });
    await this.tickets.issue('reset', phone, response);
    return {};
  }

  @Post()
  @Public()
  async change(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const phone = await this.tickets.phone('reset', request.headers.cookie);
    const account = phone ? await this.reset.account(phone) : undefined;
    if (!account) throw new ApiError(400, 'P03');
    const password = field(body, 'password');
    if (!acceptablePassword(password, field(body, 'repeat'))) throw new ApiError(400, 'P22', { field: 'password' });
    // This also signs the person in, so the page's language becomes the account's (AC4).
    const lang = field(body, 'lang') === undefined ? account.lang : langFrom(body);
    await this.db.update(accounts)
      .set({ passwordHash: await hashPassword(password), passwordIsTemporary: false, lang })
      .where(eq(accounts.id, account.id));
    await this.tickets.spend('reset', request.headers.cookie, response);
    await this.sessions.revokeAll(account.id);
    await this.attempts.clear(account.phone);
    await this.sessions.open(account.id, account.role, response);
    return {};
  }
}
