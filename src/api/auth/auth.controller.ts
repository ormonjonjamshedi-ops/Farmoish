import { acceptablePassword } from '@farmoish/contracts';
import { Body, Controller, Inject, Post, Req, Res } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { AllowBlocked, AllowTemporaryPassword, Public, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import { CodesService } from '../codes/codes.service.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field, langFrom, phoneFrom } from '../input.js';
import { Tickets } from '../register/tickets.js';
import { DB } from '../tokens.js';
import { LoginAttempts } from './attempts.js';
import { hashPassword, passwordMatches } from './passwords.js';
import { Sessions } from './sessions.js';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(LoginAttempts) private readonly attempts: LoginAttempts,
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(CodesService) private readonly codes: CodesService,
    @Inject(Tickets) private readonly tickets: Tickets,
  ) {}

  @Post('login')
  @Public()
  async login(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const phone = phoneFrom(body);
    const password = String(field(body, 'password') ?? '').slice(0, 200);
    const account = await this.attempts.guard(phone, async (tx) => {
      const [found] = await tx.select().from(accounts).where(eq(accounts.phone, phone));
      const usable = found?.status === 'approved' || found?.status === 'blocked' ? found : undefined;
      return (await passwordMatches(usable?.passwordHash, password)) ? usable! : null;
    });
    // The language chosen before the login becomes the account's, so the next SMS uses it (AC4).
    const lang = field(body, 'lang') === undefined ? account.lang : langFrom(body);
    if (lang !== account.lang) await this.db.update(accounts).set({ lang }).where(eq(accounts.id, account.id));
    if (account.role === 'admin') {
      // The password alone opens nothing: a code goes to the admin's phone (AC24).
      const { retryAfterSec } = await this.codes.request(phone, 'admin_login', lang ?? 'tg');
      await this.tickets.issue('login', phone, response);
      return { step: 'code', retryAfterSec };
    }
    await this.sessions.open(account.id, account.role, response);
    return { step: account.passwordIsTemporary ? 'set-password' : 'done' };
  }

  @Post('login/code')
  @Public()
  async loginCode(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const admin = await this.waitingAdmin(request);
    await this.codes.check(admin.phone, 'admin_login', field(body, 'code'));
    await this.tickets.spend('login', request.headers.cookie, response);
    await this.sessions.open(admin.id, 'admin', response);
    return {};
  }

  @Post('login/code/resend')
  @Public()
  async resendCode(@Req() request: Request) {
    const admin = await this.waitingAdmin(request);
    return this.codes.request(admin.phone, 'admin_login', admin.lang ?? 'tg');
  }

  /** The admin who has given the right password and not yet the code. */
  private async waitingAdmin(request: Request) {
    const phone = await this.tickets.phone('login', request.headers.cookie);
    const [account] = phone ? await this.db.select().from(accounts).where(eq(accounts.phone, phone)) : [];
    if (account?.role !== 'admin') throw new ApiError(400, 'P03');
    return account;
  }

  @Post('password')
  @SignedIn()
  @AllowTemporaryPassword()
  @AllowBlocked()
  async setPassword(@Body() body: unknown, @Session() session: CurrentSession) {
    // Only the first password is set this way; later changes go through the SMS code.
    if (!session.passwordIsTemporary) throw new ApiError(403, 'P26');
    const password = field(body, 'password');
    if (!acceptablePassword(password, field(body, 'repeat'))) throw new ApiError(400, 'P22', { field: 'password' });
    await this.db.update(accounts)
      .set({ passwordHash: await hashPassword(password), passwordIsTemporary: false })
      .where(eq(accounts.id, session.accountId));
    await this.sessions.revokeAll(session.accountId, session.tokenHash);
    return {};
  }

  @Post('logout')
  @SignedIn()
  @AllowTemporaryPassword()
  @AllowBlocked()
  async logout(@Session() session: CurrentSession, @Res({ passthrough: true }) response: Response) {
    await this.sessions.close(session.tokenHash, response);
    return {};
  }
}
