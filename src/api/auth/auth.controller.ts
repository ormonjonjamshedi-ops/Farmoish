import { acceptablePassword } from '@farmoish/contracts';
import { Body, Controller, Inject, Post, Res } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { Response } from 'express';
import { AllowTemporaryPassword, Public, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { ApiError } from '../errors.js';
import { field, phoneFrom } from '../input.js';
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
  ) {}

  @Post('login')
  @Public()
  async login(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const phone = phoneFrom(body);
    const password = String(field(body, 'password') ?? '').slice(0, 200);
    const account = await this.attempts.guard(phone, async () => {
      const [found] = await this.db.select().from(accounts).where(eq(accounts.phone, phone));
      const usable = found?.status === 'approved' ? found : undefined;
      return (await passwordMatches(usable?.passwordHash, password)) ? usable! : null;
    });
    await this.sessions.open(account.id, account.role, response);
    return { step: account.passwordIsTemporary ? 'set-password' : 'done' };
  }

  @Post('password')
  @SignedIn()
  @AllowTemporaryPassword()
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
  async logout(@Session() session: CurrentSession, @Res({ passthrough: true }) response: Response) {
    await this.sessions.close(session.tokenHash, response);
    return {};
  }
}
