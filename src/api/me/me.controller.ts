import { Controller, Get, Inject } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { AllowTemporaryPassword, Session, SignedIn, type CurrentSession } from '../access/decorators.js';
import type { Db } from '../db/database.js';
import { accounts } from '../db/schema.js';
import { DB } from '../tokens.js';

@Controller('me')
export class MeController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  @SignedIn()
  @AllowTemporaryPassword()
  async me(@Session() session: CurrentSession) {
    const [account] = await this.db.select().from(accounts).where(eq(accounts.id, session.accountId));
    return { role: account!.role, name: account!.name, phone: account!.phone, lang: account!.lang, mustSetPassword: account!.passwordIsTemporary };
  }
}
